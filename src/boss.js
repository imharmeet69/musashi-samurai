import * as THREE from 'three';
import { getTerrainHeight } from './world.js';

function buildBossMesh() {
  const root = new THREE.Group();
  root.scale.setScalar(1.45);

  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1b1718, roughness: 0.38, metalness: 0.55 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x8c1e16, roughness: 0.72, side: THREE.DoubleSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb04c, metalness: 0.82, roughness: 0.25 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98c6c, roughness: 0.8 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc2d1dc, metalness: 0.9, roughness: 0.16 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.76, 0.34), obsidianMat);
  leftLeg.position.set(-0.22, 0.38, 0);
  leftLeg.castShadow = true;
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.76, 0.34), obsidianMat);
  rightLeg.position.set(0.22, 0.38, 0);
  rightLeg.castShadow = true;
  root.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.92, 0.52), obsidianMat);
  torso.position.set(0, 1.18, 0);
  torso.castShadow = true;
  root.add(torso);

  // Broad samurai shoulder guards (sode)
  for (const dir of [-1, 1]) {
    const sode = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.48), crimsonMat);
    sode.position.set(dir * 0.56, 1.44, 0);
    sode.rotation.z = dir * -0.18;
    sode.castShadow = true;
    root.add(sode);
  }

  // Flowing crimson war cape
  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.35), crimsonMat);
  cape.position.set(0, 1.0, -0.32);
  cape.rotation.x = 0.2;
  root.add(cape);

  // Head + intimidating kabuto with crescent horns
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
  head.position.set(0, 1.84, 0);
  root.add(head);

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.19, 0.42), obsidianMat);
  mask.position.set(0, 1.72, 0.02);
  root.add(mask);

  const kabuto = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.52), obsidianMat);
  kabuto.position.set(0, 2.02, 0);
  kabuto.castShadow = true;
  root.add(kabuto);

  for (const dir of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.08), goldMat);
    horn.position.set(dir * 0.24, 2.28, 0.22);
    horn.rotation.z = dir * -0.62;
    root.add(horn);
  }

  const telegraphMat = new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0 });
  const telegraph = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), telegraphMat);
  telegraph.position.set(0, 2.65, 0.1);
  root.add(telegraph);

  // Great odachi sword arm
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.58, 1.48, 0.06);
  root.add(weaponArm);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), obsidianMat);
  arm.position.set(0, -0.24, 0.12);
  arm.rotation.x = -0.5;
  weaponArm.add(arm);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.18), goldMat);
  guard.position.set(0, -0.4, 0.38);
  weaponArm.add(guard);

  const odachi = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.85, 0.11), bladeMat);
  odachi.position.set(0, 0.15, 0.72);
  odachi.rotation.x = -1.1;
  odachi.castShadow = true;
  weaponArm.add(odachi);

  return { root, leftLeg, rightLeg, weaponArm, torso, obsidianMat, telegraphMat, cape };
}

export function createBoss(scene) {
  const parts = buildBossMesh();
  scene.add(parts.root);

  const boss = {
    name: 'KURODA THE GATEKEEPER',
    isBoss: true,
    mesh: parts.root,
    parts,
    pos: new THREE.Vector3(0, getTerrainHeight(0, -64), -64),
    vel: new THREE.Vector3(),
    radius: 1.25,
    hp: 340,
    maxHp: 340,
    damage: 24,
    goldReward: 120,
    alive: true,
    engaged: false,
    facingYaw: 0,
    state: 'idle', // idle | chase | telegraph | combo1 | combo2 | slam | recover | stagger
    stateTimer: 0,
    comboCount: 0,
    hurtTimer: 0,
    walkCycle: 0,

    takeDamage(dmg, attackerPos, knockback = 4) {
      if (!boss.alive) return false;
      boss.engaged = true;
      boss.hp = Math.max(0, boss.hp - dmg);
      boss.hurtTimer = 0.15;
      if (attackerPos) {
        const k = boss.pos.clone().sub(attackerPos);
        k.y = 0;
        if (k.lengthSq() > 0.001) k.normalize();
        boss.vel.addScaledVector(k, knockback * 0.45);
      }
      if (boss.hp <= 0) {
        boss.alive = false;
        boss.mesh.visible = false;
        return true;
      }
      return false;
    },

    onParried() {
      boss.state = 'stagger';
      boss.stateTimer = 1.25;
      boss.parts.telegraphMat.opacity = 0;
    },

    reset() {
      boss.pos.set(0, getTerrainHeight(0, -64), -64);
      boss.vel.set(0, 0, 0);
      boss.hp = boss.maxHp;
      boss.alive = true;
      boss.engaged = false;
      boss.state = 'idle';
      boss.stateTimer = 0;
      boss.mesh.visible = true;
      boss.mesh.position.copy(boss.pos);
    },

    update(dt, player, combat, time) {
      if (!boss.alive) return;

      boss.parts.cape.rotation.x = 0.18 + Math.sin(time * 3.5) * 0.08;

      if (boss.hurtTimer > 0) {
        boss.hurtTimer -= dt;
        boss.parts.obsidianMat.emissive.setHex(0xb82b1e);
        boss.parts.obsidianMat.emissiveIntensity = boss.hurtTimer * 5;
      } else {
        boss.parts.obsidianMat.emissive.setHex(0x000000);
        boss.parts.obsidianMat.emissiveIntensity = 0;
      }

      const toPlayer = player.pos.clone().sub(boss.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();

      if (!boss.engaged && dist < 24) {
        boss.engaged = true;
        boss.state = 'chase';
      }
      if (!boss.engaged) return;

      if (boss.state === 'stagger') {
        boss.stateTimer -= dt;
        boss.parts.weaponArm.rotation.set(0.5, 0.3, 0);
        if (boss.stateTimer <= 0) boss.state = 'chase';
      } else if (boss.state === 'chase') {
        boss.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
        if (dist <= 4.3) {
          boss.state = 'telegraph';
          boss.stateTimer = 0.56;
          boss.comboCount = Math.random() < 0.55 ? 2 : 3;
        } else {
          toPlayer.normalize();
          boss.pos.addScaledVector(toPlayer, 5.2 * dt);
          boss.walkCycle += dt * 7;
        }
      } else if (boss.state === 'telegraph') {
        boss.stateTimer -= dt;
        boss.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
        boss.parts.weaponArm.rotation.set(-2.2, -0.8, 0);
        boss.parts.telegraphMat.opacity = 0.9;
        if (boss.stateTimer <= 0) {
          boss.parts.telegraphMat.opacity = 0;
          boss.state = 'combo1';
          boss.stateTimer = 0.24;
          const res = dist < 4.9 ? combat.applyDamageToPlayer(player, boss.damage - 4, boss.pos) : null;
          if (res?.result === 'parried') boss.onParried();
        }
      } else if (boss.state === 'combo1') {
        boss.stateTimer -= dt;
        boss.parts.weaponArm.rotation.set(-0.6, 1.3, 0.4);
        if (boss.stateTimer <= 0) {
          boss.state = 'combo2';
          boss.stateTimer = 0.28;
          boss.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
          if (dist < 4.9) {
            const res = combat.applyDamageToPlayer(player, boss.damage - 2, boss.pos);
            if (res.result === 'parried') boss.onParried();
          }
        }
      } else if (boss.state === 'combo2') {
        boss.stateTimer -= dt;
        boss.parts.weaponArm.rotation.set(-0.5, -1.2, -0.4);
        if (boss.stateTimer <= 0) {
          if (boss.comboCount >= 3) {
            boss.state = 'slam_windup';
            boss.stateTimer = 0.42;
            boss.parts.telegraphMat.opacity = 0.95;
          } else {
            boss.state = 'recover';
            boss.stateTimer = 1.05;
          }
        }
      } else if (boss.state === 'slam_windup') {
        boss.stateTimer -= dt;
        boss.facingYaw = Math.atan2(toPlayer.x, toPlayer.z);
        boss.parts.weaponArm.rotation.set(-2.5, 0, 0);
        if (boss.stateTimer <= 0) {
          boss.parts.telegraphMat.opacity = 0;
          boss.state = 'recover';
          boss.stateTimer = 1.25;
          boss.parts.weaponArm.rotation.set(0.95, 0, 0);
          combat.spawnSparks(boss.pos, 0xff7b2e, 18, 8.5);
          if (dist < 5.6) {
            const res = combat.applyDamageToPlayer(player, boss.damage + 8, boss.pos);
            if (res.result === 'parried') boss.onParried();
          }
        }
      } else if (boss.state === 'recover') {
        boss.stateTimer -= dt;
        boss.parts.weaponArm.rotation.x *= 0.9;
        boss.parts.weaponArm.rotation.y *= 0.9;
        if (boss.stateTimer <= 0) boss.state = 'chase';
      }

      boss.pos.addScaledVector(boss.vel, dt);
      boss.vel.multiplyScalar(Math.max(0, 1 - dt * 9));
      boss.pos.x = Math.max(-24, Math.min(24, boss.pos.x));
      boss.pos.z = Math.max(-72, Math.min(-42, boss.pos.z));
      boss.pos.y = getTerrainHeight(boss.pos.x, boss.pos.z);

      boss.mesh.position.copy(boss.pos);
      boss.mesh.rotation.y = boss.facingYaw;
      const swing = Math.sin(boss.walkCycle) * 0.35;
      boss.parts.leftLeg.rotation.x = swing;
      boss.parts.rightLeg.rotation.x = -swing;
    },
  };

  boss.reset();
  return boss;
}
