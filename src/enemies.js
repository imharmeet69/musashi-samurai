import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

function buildEnemyMesh(type) {
  const isSamurai = type === 'samurai';
  const root = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: isSamurai ? 0x6b1d19 : 0x3b3530,
    roughness: isSamurai ? 0.48 : 0.82,
    metalness: isSamurai ? 0.35 : 0.1,
  });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x22201f, roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99f7d, roughness: 0.8 });
  const hatMat = new THREE.MeshStandardMaterial({
    color: isSamurai ? 0x241d1c : 0x8f7748,
    roughness: isSamurai ? 0.45 : 0.9,
    metalness: isSamurai ? 0.45 : 0.0,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xaab4bd,
    metalness: 0.8,
    roughness: 0.25,
  });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.28), clothMat);
  leftLeg.position.set(-0.18, 0.36, 0);
  leftLeg.castShadow = true;
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.28), clothMat);
  rightLeg.position.set(0.18, 0.36, 0);
  rightLeg.castShadow = true;
  root.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(isSamurai ? 0.74 : 0.62, 0.8, 0.4), armorMat);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), skinMat);
  head.position.set(0, 1.68, 0);
  head.castShadow = true;
  root.add(head);

  if (isSamurai) {
    // Kabuto helmet with subtle horns
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.46), hatMat);
    helmet.position.set(0, 1.84, 0);
    root.add(helmet);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99c3c, metalness: 0.7, roughness: 0.3 });
    for (const dir of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), goldMat);
      horn.position.set(dir * 0.16, 2.02, 0.18);
      horn.rotation.z = dir * -0.45;
      root.add(horn);
    }
  } else {
    // Ashigaru conical jingasa hat
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.28, 6), hatMat);
    hat.position.set(0, 1.94, 0);
    hat.castShadow = true;
    root.add(hat);
  }

  // Telegraph glint orb (glows crimson before striking)
  const telegraphMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0 });
  const telegraph = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), telegraphMat);
  telegraph.position.set(0, 2.25, 0.1);
  root.add(telegraph);

  // Weapon arm
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.45, 1.3, 0);
  root.add(weaponArm);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.2), armorMat);
  arm.position.set(0, -0.22, 0.1);
  arm.rotation.x = -0.5;
  weaponArm.add(arm);

  const bladeLen = isSamurai ? 1.25 : 1.65; // ashigaru carry yari/spear-like blades
  const weapon = new THREE.Mesh(new THREE.BoxGeometry(0.05, bladeLen, 0.08), bladeMat);
  weapon.position.set(0, -0.1, 0.45);
  weapon.rotation.x = -1.2;
  weapon.castShadow = true;
  weaponArm.add(weapon);

  // Floating world HP bar
  const barGroup = new THREE.Group();
  barGroup.position.set(0, 2.55, 0);
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x16110e, side: THREE.DoubleSide })
  );
  barGroup.add(bg);
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xd43d2c, side: THREE.DoubleSide })
  );
  fill.position.z = 0.01;
  barGroup.add(fill);
  barGroup.visible = false;
  root.add(barGroup);

  return { root, leftLeg, rightLeg, weaponArm, armorMat, telegraphMat, barGroup, fill };
}

const ENEMY_SPAWNS = [
  { type: 'ashigaru', x: 5.5, z: 32, patrol: [[-2, 32], [11, 26]] },
  { type: 'ashigaru', x: -7.5, z: 21, patrol: [[-10, 22], [2, 16]] },
  { type: 'samurai', x: 4.0, z: 6, patrol: [[0, 10], [8, 2]] },
  { type: 'ashigaru', x: -8.5, z: -7, patrol: [[-11, -3], [-2, -13]] },
  { type: 'ashigaru', x: 11.5, z: -14, patrol: [[6, -11], [15, -21]] },
  { type: 'samurai', x: -3.0, z: -31, patrol: [[-9, -28], [4, -35]] },
  { type: 'ashigaru', x: 6.5, z: -43, patrol: [[0, -40], [12, -46]] },
];

export function createEnemies(scene) {
  const list = [];

  function spawnAll() {
    for (const old of list) scene.remove(old.mesh);
    list.length = 0;

    for (const cfg of ENEMY_SPAWNS) {
      const isSamurai = cfg.type === 'samurai';
      const parts = buildEnemyMesh(cfg.type);
      const y = getTerrainHeight(cfg.x, cfg.z);
      parts.root.position.set(cfg.x, y, cfg.z);
      scene.add(parts.root);

      const maxHp = isSamurai ? 115 : 70;
      const enemy = {
        type: cfg.type,
        isBoss: false,
        mesh: parts.root,
        parts,
        pos: new THREE.Vector3(cfg.x, y, cfg.z),
        vel: new THREE.Vector3(),
        radius: isSamurai ? 0.78 : 0.68,
        hp: maxHp,
        maxHp,
        damage: isSamurai ? 24 : 15,
        goldReward: isSamurai ? 40 : 22,
        speed: isSamurai ? 5.5 : 4.9,
        aggroRange: 20,
        attackRange: isSamurai ? 2.6 : 2.9,
        patrolPoints: cfg.patrol,
        patrolIdx: 0,
        state: 'patrol', // patrol | chase | telegraph | attack | recover | stagger
        stateTimer: 0,
        hurtTimer: 0,
        walkCycle: 0,
        alive: true,
        facingYaw: 0,
        baseColor: isSamurai ? 0x6b1d19 : 0x3b3530,

        takeDamage(dmg, attackerPos, knockback = 5) {
          if (!enemy.alive) return false;
          enemy.hp = Math.max(0, enemy.hp - dmg);
          enemy.hurtTimer = 0.18;
          enemy.parts.barGroup.visible = true;
          enemy.parts.fill.scale.x = Math.max(0.001, enemy.hp / enemy.maxHp);
          enemy.parts.fill.position.x = -0.51 * (1 - enemy.hp / enemy.maxHp);
          if (attackerPos) {
            const k = enemy.pos.clone().sub(attackerPos);
            k.y = 0;
            if (k.lengthSq() > 0.001) k.normalize();
            enemy.vel.addScaledVector(k, knockback);
          }
          if (enemy.state === 'patrol') enemy.state = 'chase';
          if (enemy.hp <= 0) {
            enemy.alive = false;
            enemy.mesh.visible = false;
            return true;
          }
          return false;
        },

        onParried() {
          enemy.state = 'stagger';
          enemy.stateTimer = 0.9;
          enemy.parts.telegraphMat.opacity = 0;
        },
      };
      list.push(enemy);
    }
  }

  let alertCooldown = 0;

  function update(dt, player, combat, camera, colliders, onSpotPlayer) {
    if (alertCooldown > 0) alertCooldown = Math.max(0, alertCooldown - dt);
    let nearbyCount = 0;
    for (const e of list) {
      if (!e.alive) continue;

      if (e.hurtTimer > 0) {
        e.hurtTimer -= dt;
        e.parts.armorMat.emissive.setHex(0xaa3020);
        e.parts.armorMat.emissiveIntensity = e.hurtTimer * 4;
      } else {
        e.parts.armorMat.emissive.setHex(0x000000);
        e.parts.armorMat.emissiveIntensity = 0;
      }

      const toPlayer = player.pos.clone().sub(e.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      if (dist < 22) nearbyCount++;

      // Face player camera on world HP bar
      if (e.parts.barGroup.visible) {
        e.parts.barGroup.lookAt(camera.position);
      }

      if (e.state === 'stagger') {
        e.stateTimer -= dt;
        e.parts.weaponArm.rotation.x = 0.6;
        if (e.stateTimer <= 0) e.state = 'chase';
      } else if (e.state === 'patrol') {
        const [tx, tz] = e.patrolPoints[e.patrolIdx];
        const dx = tx - e.pos.x;
        const dz = tz - e.pos.z;
        const pd = Math.hypot(dx, dz);
        if (pd < 0.8) {
          e.patrolIdx = (e.patrolIdx + 1) % e.patrolPoints.length;
        } else {
          e.facingYaw = Math.atan2(dx, dz);
          e.pos.x += (dx / pd) * e.speed * 0.48 * dt;
          e.pos.z += (dz / pd) * e.speed * 0.48 * dt;
          e.walkCycle += dt * 5;
        }
        if (dist < e.aggroRange && player.pos.z < 46) {
          e.state = 'chase';
          // Alert nearby patrol allies to converge
          for (const ally of list) {
            if (ally !== e && ally.alive && ally.state === 'patrol') {
              const ad = Math.hypot(ally.pos.x - e.pos.x, ally.pos.z - e.pos.z);
              if (ad < 26) ally.state = 'chase';
            }
          }
          if (onSpotPlayer && alertCooldown <= 0) {
            alertCooldown = 6.0;
            const speaker = e.type === 'samurai' ? 'Enemy Samurai' : 'Enemy Ashigaru';
            onSpotPlayer(speaker, e.pos);
          }
        }
      } else if (e.state === 'chase') {
        if (dist > e.aggroRange * 1.65 || player.pos.z > 48) {
          e.state = 'patrol';
        } else {
          e.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
          if (dist <= e.attackRange) {
            e.state = 'telegraph';
            e.stateTimer = e.type === 'samurai' ? 0.38 : 0.44;
          } else {
            toPlayer.normalize();
            e.pos.addScaledVector(toPlayer, e.speed * dt);
            e.walkCycle += dt * 8;
          }
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
        e.parts.weaponArm.rotation.x = -2.1;
        e.parts.telegraphMat.opacity = 0.85;
        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.2;
          e.parts.telegraphMat.opacity = 0;
          // Lunge and strike if in range
          if (dist < e.attackRange + 0.9) {
            const res = combat.applyDamageToPlayer(player, e.damage, e.pos);
            if (res.result === 'parried') e.onParried();
          }
        }
      } else if (e.state === 'attack') {
        e.stateTimer -= dt;
        e.parts.weaponArm.rotation.x = 0.85;
        if (e.stateTimer <= 0) {
          e.state = 'recover';
          e.stateTimer = 0.58;
        }
      } else if (e.state === 'recover') {
        e.stateTimer -= dt;
        e.parts.weaponArm.rotation.x *= 0.9;
        if (e.stateTimer <= 0) e.state = 'chase';
      }

      // Knockback velocity & simple obstacle push
      e.pos.addScaledVector(e.vel, dt);
      e.vel.multiplyScalar(Math.max(0, 1 - dt * 9));
      for (const c of colliders) {
        const dx = e.pos.x - c.x;
        const dz = e.pos.z - c.z;
        const d = Math.hypot(dx, dz);
        const minD = e.radius + c.r;
        if (d < minD && d > 0.001) {
          e.pos.x += (dx / d) * (minD - d);
          e.pos.z += (dz / d) * (minD - d);
        }
      }

      e.pos.y = getTerrainHeight(e.pos.x, e.pos.z);
      e.mesh.position.copy(e.pos);
      e.mesh.rotation.y = e.facingYaw;
      const swing = Math.sin(e.walkCycle) * 0.42;
      e.parts.leftLeg.rotation.x = swing;
      e.parts.rightLeg.rotation.x = -swing;
    }

    return nearbyCount;
  }

  spawnAll();

  return {
    list,
    update,
    reset: spawnAll,
  };
}
