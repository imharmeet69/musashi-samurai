import * as THREE from 'three';
import { getTerrainHeight, getWorldBounds } from './world.js';

export const WEAPON_CATALOG = [
  {
    id: 'ronin_uchigatana',
    name: 'Ronin Uchigatana',
    price: 0,
    baseDamage: 20,
    wearRate: 1.0,
    bladeColor: 0xcbd6df,
    hiltColor: 0x262121,
    guardColor: 0x7a6544,
    desc: 'Musashi’s trusty worn steel.',
  },
  {
    id: 'murasame',
    name: 'Murasame Blade',
    price: 65,
    baseDamage: 30,
    wearRate: 0.85,
    bladeColor: 0x9ec4e6,
    hiltColor: 0x1d2b3b,
    guardColor: 0xaab9c7,
    desc: 'Cool blue temper, swift & keen.',
  },
  {
    id: 'bizen_crimson',
    name: 'Bizen Crimson',
    price: 120,
    baseDamage: 42,
    wearRate: 0.7,
    bladeColor: 0xd98a7c,
    hiltColor: 0x451513,
    guardColor: 0xb8863d,
    desc: 'Heavy crimson hamon forged for war.',
  },
  {
    id: 'niten_ichi',
    name: 'Niten-ichi Steel',
    price: 190,
    baseDamage: 56,
    wearRate: 0.55,
    bladeColor: 0xeef4fa,
    hiltColor: 0x1c1714,
    guardColor: 0xe0b354,
    desc: 'Masterwork edge worthy of legends.',
  },
];

function buildMusashiMesh() {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9b08e, roughness: 0.75 });
  const hakamaMat = new THREE.MeshStandardMaterial({ color: 0x1f2833, roughness: 0.88 });
  const haoriMat = new THREE.MeshStandardMaterial({ color: 0x3b352f, roughness: 0.85 });
  const sashMat = new THREE.MeshStandardMaterial({ color: 0x9c3526, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.8 });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs (hakama)
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.3), hakamaMat);
  leftLeg.position.set(-0.18, 0.36, 0);
  leftLeg.castShadow = true;
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.3), hakamaMat);
  rightLeg.position.set(0.18, 0.36, 0);
  rightLeg.castShadow = true;
  bodyPivot.add(rightLeg);

  // Torso (kimono + haori coat)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.78, 0.38), haoriMat);
  torso.position.set(0, 1.08, 0);
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Crimson obi sash
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), sashMat);
  sash.position.set(0, 0.78, 0);
  bodyPivot.add(sash);

  // Scabbard (saya) on left hip
  const saya = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.15), hairMat);
  saya.position.set(-0.38, 0.76, 0.25);
  saya.rotation.x = 0.25;
  bodyPivot.add(saya);

  // Head + samurai topknot (chonmage)
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
  head.position.set(0, 1.68, 0);
  head.castShadow = true;
  bodyPivot.add(head);

  const headband = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.07, 0.39), sashMat);
  headband.position.set(0, 1.76, 0);
  bodyPivot.add(headband);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.38), hairMat);
  hair.position.set(0, 1.84, 0.02);
  bodyPivot.add(hair);

  const knot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.2), hairMat);
  knot.position.set(0, 1.96, 0.1);
  bodyPivot.add(knot);

  // Left arm
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), haoriMat);
  leftArm.position.set(-0.44, 1.12, 0);
  leftArm.castShadow = true;
  bodyPivot.add(leftArm);

  // Right arm pivot holding the katana
  const swordArm = new THREE.Group();
  swordArm.position.set(0.42, 1.32, 0.06);
  bodyPivot.add(swordArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.22), haoriMat);
  rightArm.position.set(0, -0.24, 0.12);
  rightArm.rotation.x = -0.6;
  rightArm.castShadow = true;
  swordArm.add(rightArm);

  // Katana group
  const katanaGroup = new THREE.Group();
  katanaGroup.position.set(0, -0.42, 0.32);
  katanaGroup.rotation.x = -1.15;
  swordArm.add(katanaGroup);

  const hiltMat = new THREE.MeshStandardMaterial({ color: 0x262121, roughness: 0.9 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0x7a6544, metalness: 0.65, roughness: 0.4 });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd6df,
    metalness: 0.88,
    roughness: 0.18,
  });

  const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.3, 0.055), hiltMat);
  hilt.position.y = -0.15;
  katanaGroup.add(hilt);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.12), guardMat);
  katanaGroup.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.038, 1.28, 0.07), bladeMat);
  blade.position.y = 0.66;
  blade.castShadow = true;
  katanaGroup.add(blade);

  return { root, bodyPivot, leftLeg, rightLeg, leftArm, swordArm, katanaGroup, bladeMat, hiltMat, guardMat };
}

export function createPlayer(scene) {
  const parts = buildMusashiMesh();
  scene.add(parts.root);

  const state = {
    mesh: parts.root,
    parts,
    pos: new THREE.Vector3(0, getTerrainHeight(0, 58), 58),
    vel: new THREE.Vector3(),
    facingYaw: Math.PI, // facing -Z toward enemy castle
    camYaw: Math.PI,
    camPitch: 0.24,

    hp: 100,
    maxHp: 100,
    gold: 30,
    onigiri: 2,
    chojiOil: 1,
    condition: 100, // sword sharpness 0-100

    ownedWeapons: ['ronin_uchigatana'],
    weaponId: 'ronin_uchigatana',
    upgradeLevel: 1,

    // Action states
    rolling: false,
    rollTimer: 0,
    rollDir: new THREE.Vector3(),
    invulnTimer: 0,
    blocking: false,
    parryWindow: 0,

    // Attack state (driven by combat.js)
    attackType: null, // 'light' | 'heavy'
    attackTimer: 0,
    attackDuration: 0,
    attackHitDone: false,
    comboStep: 0,

    walkCycle: 0,
    hurtTimer: 0,
    oilSparkTimer: 0,
    stats: {
      enemiesDefeated: 0,
      parries: 0,
      oilUsed: 0,
    },
  };

  function getWeapon() {
    return WEAPON_CATALOG.find((w) => w.id === state.weaponId) || WEAPON_CATALOG[0];
  }

  function getEffectiveDamage(isHeavy) {
    const w = getWeapon();
    const upgradeBonus = (state.upgradeLevel - 1) * 6;
    const base = (w.baseDamage + upgradeBonus) * (isHeavy ? 1.75 : 1.0);
    // Rust / dullness penalty
    let condMult = 1.0;
    if (state.condition <= 0) condMult = 0.28;
    else if (state.condition < 50) condMult = 0.45 + (state.condition / 50) * 0.55;
    return Math.max(3, Math.round(base * condMult));
  }

  function getWearAmount(baseWear) {
    const w = getWeapon();
    const upgradeMult = Math.max(0.45, 1 - (state.upgradeLevel - 1) * 0.12);
    return baseWear * w.wearRate * upgradeMult;
  }

  function updateBladeVisuals() {
    const w = getWeapon();
    const rustColor = new THREE.Color(0x7c3419);
    const cleanColor = new THREE.Color(w.bladeColor);
    const rustFactor = state.condition < 50 ? 1 - state.condition / 50 : 0;

    parts.bladeMat.color.copy(cleanColor).lerp(rustColor, rustFactor * 0.92);
    parts.bladeMat.roughness = 0.18 + rustFactor * 0.72;
    parts.bladeMat.metalness = 0.88 - rustFactor * 0.68;
    parts.hiltMat.color.setHex(w.hiltColor);
    parts.guardMat.color.setHex(w.guardColor);

    if (state.oilSparkTimer > 0) {
      parts.bladeMat.emissive.setHex(0x8ec9ff);
      parts.bladeMat.emissiveIntensity = state.oilSparkTimer * 1.4;
    } else {
      parts.bladeMat.emissive.setHex(0x000000);
      parts.bladeMat.emissiveIntensity = 0;
    }
  }

  function applyChojiOil() {
    if (state.chojiOil <= 0) return { ok: false, msg: 'No Choji Oil remaining!' };
    if (state.condition >= 99.5) return { ok: false, msg: 'Blade is already spotless.' };
    state.chojiOil -= 1;
    state.condition = 100;
    state.oilSparkTimer = 0.85;
    state.stats.oilUsed += 1;
    updateBladeVisuals();
    return { ok: true, msg: 'Blade cleaned with Choji Oil (100%)' };
  }

  function eatOnigiri() {
    if (state.onigiri <= 0) return { ok: false, msg: 'No Onigiri remaining!' };
    if (state.hp >= state.maxHp) return { ok: false, msg: 'HP is already full.' };
    state.onigiri -= 1;
    const heal = Math.min(40, state.maxHp - state.hp);
    state.hp += heal;
    return { ok: true, heal, msg: `Ate Onigiri (+${heal} HP)` };
  }

  function resolveCollisions(colliders) {
    const bounds = getWorldBounds();
    state.pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, state.pos.x));
    state.pos.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, state.pos.z));

    const pr = 0.65;
    for (const c of colliders) {
      const dx = state.pos.x - c.x;
      const dz = state.pos.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = pr + c.r;
      if (dist < minD && dist > 0.0001) {
        const push = minD - dist;
        state.pos.x += (dx / dist) * push;
        state.pos.z += (dz / dist) * push;
      }
    }
  }

  function update(dt, keys, colliders, camera, canMove = true) {
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.parryWindow > 0) state.parryWindow = Math.max(0, state.parryWindow - dt);
    if (state.hurtTimer > 0) state.hurtTimer = Math.max(0, state.hurtTimer - dt);
    if (state.oilSparkTimer > 0) state.oilSparkTimer = Math.max(0, state.oilSparkTimer - dt);

    const forward = new THREE.Vector3(Math.sin(state.camYaw), 0, Math.cos(state.camYaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);

    const move = new THREE.Vector3();
    if (canMove && !state.rolling) {
      if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
      if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
      if (keys['KeyD'] || keys['ArrowRight']) move.sub(right);
      if (keys['KeyA'] || keys['ArrowLeft']) move.add(right);
      if (keys._joyX || keys._joyY) {
        move.addScaledVector(forward, -keys._joyY);
        move.addScaledVector(right, -keys._joyX);
      }
    }

    const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys._sprintToggle);
    const isMoving = move.lengthSq() > 0.001;

    if (state.rolling) {
      state.rollTimer -= dt;
      state.pos.addScaledVector(state.rollDir, 13.5 * dt);
      parts.bodyPivot.rotation.x = Math.sin((1 - state.rollTimer / 0.36) * Math.PI) * 1.15;
      if (state.rollTimer <= 0) {
        state.rolling = false;
        parts.bodyPivot.rotation.x = 0;
      }
    } else if (isMoving) {
      move.normalize();
      const speed = state.blocking ? 3.8 : state.attackType ? 3.2 : sprinting ? 10.6 : 6.6;
      state.pos.addScaledVector(move, speed * dt);

      const targetYaw = Math.atan2(move.x, move.z);
      let diff = targetYaw - state.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      state.facingYaw += diff * Math.min(1, dt * 12);

      state.walkCycle += dt * (sprinting ? 12.5 : 8.5);
    } else {
      state.walkCycle *= 0.9;
    }

    // Apply subtle knockback velocity
    state.pos.addScaledVector(state.vel, dt);
    state.vel.multiplyScalar(Math.max(0, 1 - dt * 10));

    resolveCollisions(colliders);
    state.pos.y = getTerrainHeight(state.pos.x, state.pos.z);

    // Animate mesh
    parts.root.position.copy(state.pos);
    parts.root.rotation.y = state.facingYaw;

    const swing = Math.sin(state.walkCycle) * (isMoving ? 0.5 : 0);
    parts.leftLeg.rotation.x = swing;
    parts.rightLeg.rotation.x = -swing;
    parts.leftArm.rotation.x = -swing * 0.65;

    // Sword arm animation (attack / block / idle)
    if (state.attackType) {
      const p = 1 - state.attackTimer / state.attackDuration;
      if (state.attackType === 'light') {
        const sweep = (state.comboStep % 2 === 0 ? 1 : -1);
        parts.swordArm.rotation.x = -0.8 + Math.sin(p * Math.PI) * 1.1;
        parts.swordArm.rotation.y = sweep * (-1.3 + p * 2.6);
        parts.swordArm.rotation.z = sweep * 0.45;
      } else {
        // Heavy overhead cleave
        parts.swordArm.rotation.y = 0;
        parts.swordArm.rotation.z = 0;
        parts.swordArm.rotation.x = p < 0.35 ? -2.2 * (p / 0.35) : -2.2 + ((p - 0.35) / 0.65) * 3.1;
      }
    } else if (state.blocking) {
      parts.swordArm.rotation.set(-0.9, 0.75, 0.75);
    } else {
      parts.swordArm.rotation.set(swing * 0.35, 0, 0);
    }

    updateBladeVisuals();

    // Third-person orbit camera (smooth, frame-rate-independent while moving & turning)
    const camDist = 7.4;
    const camHeight = 2.8 + Math.sin(state.camPitch) * 3.8;
    const horizDist = Math.cos(state.camPitch) * camDist;
    const targetCamPos = new THREE.Vector3(
      state.pos.x - Math.sin(state.camYaw) * horizDist,
      state.pos.y + camHeight,
      state.pos.z - Math.cos(state.camYaw) * horizDist
    );
    const groundAtCam = getTerrainHeight(targetCamPos.x, targetCamPos.z) + 1.1;
    if (targetCamPos.y < groundAtCam) targetCamPos.y = groundAtCam;

    const camAlpha = 1 - Math.exp(-18 * dt);
    camera.position.lerp(targetCamPos, camAlpha);
    camera.lookAt(state.pos.x, state.pos.y + 1.65, state.pos.z);
  }

  function startRoll(keys) {
    if (state.rolling || state.attackType) return;
    const forward = new THREE.Vector3(Math.sin(state.camYaw), 0, Math.cos(state.camYaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const dir = new THREE.Vector3();
    if (keys['KeyW'] || keys['ArrowUp']) dir.add(forward);
    if (keys['KeyS'] || keys['ArrowDown']) dir.sub(forward);
    if (keys['KeyD'] || keys['ArrowRight']) dir.sub(right);
    if (keys['KeyA'] || keys['ArrowLeft']) dir.add(right);
    if (keys._joyX || keys._joyY) {
      dir.addScaledVector(forward, -keys._joyY);
      dir.addScaledVector(right, -keys._joyX);
    }
    if (dir.lengthSq() < 0.001) {
      dir.set(Math.sin(state.facingYaw), 0, Math.cos(state.facingYaw));
    } else {
      dir.normalize();
      state.facingYaw = Math.atan2(dir.x, dir.z);
    }
    state.rollDir.copy(dir);
    state.rolling = true;
    state.rollTimer = 0.36;
    state.invulnTimer = 0.42;
  }

  function reset() {
    state.pos.set(0, getTerrainHeight(0, 58), 58);
    state.vel.set(0, 0, 0);
    state.facingYaw = Math.PI;
    state.camYaw = Math.PI;
    state.camPitch = 0.24;
    state.hp = state.maxHp;
    state.gold = 30;
    state.onigiri = 2;
    state.chojiOil = 1;
    state.condition = 100;
    state.ownedWeapons = ['ronin_uchigatana'];
    state.weaponId = 'ronin_uchigatana';
    state.upgradeLevel = 1;
    state.rolling = false;
    state.blocking = false;
    state.attackType = null;
    state.invulnTimer = 0;
    state.stats = { enemiesDefeated: 0, parries: 0, oilUsed: 0 };
    updateBladeVisuals();
  }

  updateBladeVisuals();

  Object.assign(state, {
    getWeapon,
    getEffectiveDamage,
    getWearAmount,
    updateBladeVisuals,
    applyChojiOil,
    eatOnigiri,
    startRoll,
    update,
    reset,
  });

  return state;
}
