import * as THREE from 'three';
import { getTerrainHeight } from './world.js';
import { WEAPON_CATALOG } from './player.js';

export const SMITH_POS = { x: -11, z: 48 };
export const SHOP_PRICES = {
  chojiOil: 20,
  onigiri: 15,
};

export function getUpgradeCost(level) {
  return 25 + (level - 1) * 22;
}

export function createWeaponsmith(scene, colliders) {
  const group = new THREE.Group();
  const baseY = getTerrainHeight(SMITH_POS.x, SMITH_POS.z);
  group.position.set(SMITH_POS.x, baseY, SMITH_POS.z);
  group.rotation.y = 0.55;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4f3220, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57524c, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c2f33, metalness: 0.72, roughness: 0.35 });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6e1f });

  // Timber canopy forge shed
  for (const [px, pz] of [[-2.6, -2.0], [2.6, -2.0], [-2.6, 2.0], [2.6, 2.0]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), woodMat);
    post.position.set(px, 1.8, pz);
    post.castShadow = true;
    group.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 5.2), roofMat);
  roof.position.set(0, 3.7, 0);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  group.add(roof);

  // Hearth / charcoal forge
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 1.5), stoneMat);
  hearth.position.set(-1.3, 0.55, -0.9);
  hearth.castShadow = true;
  group.add(hearth);
  const coals = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.8), emberMat);
  coals.position.set(-1.3, 1.12, -0.9);
  group.add(coals);

  const forgeLight = new THREE.PointLight(0xff7724, 14, 12, 1.5);
  forgeLight.position.set(-1.3, 1.9, -0.7);
  group.add(forgeLight);

  // Anvil
  const anvilBase = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.75), woodMat);
  anvilBase.position.set(0.6, 0.32, 0.2);
  group.add(anvilBase);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.42), ironMat);
  anvil.position.set(0.6, 0.82, 0.2);
  anvil.castShadow = true;
  group.add(anvil);

  // Warm lantern hanging at entrance
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 0.42),
    new THREE.MeshBasicMaterial({ color: 0xffd185 })
  );
  lantern.position.set(2.4, 2.7, 1.8);
  group.add(lantern);

  // Blacksmith NPC
  const npc = new THREE.Group();
  npc.position.set(0.5, 0, -0.7);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99c7a, roughness: 0.8 });
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.92 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.1, 0.42), apronMat);
  body.position.y = 0.95;
  body.castShadow = true;
  npc.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
  head.position.y = 1.7;
  npc.add(head);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), clothMat);
  band.position.y = 1.82;
  npc.add(band);

  const hammerArm = new THREE.Group();
  hammerArm.position.set(0.46, 1.35, 0.08);
  npc.add(hammerArm);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.52, 0.2), skinMat);
  arm.position.set(0, -0.2, 0.12);
  arm.rotation.x = -0.6;
  hammerArm.add(arm);
  const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.18), ironMat);
  hammer.position.set(0, -0.35, 0.42);
  hammerArm.add(hammer);

  group.add(npc);
  scene.add(group);
  colliders.push({ x: SMITH_POS.x - 1.0, z: SMITH_POS.z - 0.8, r: 1.5 });

  function update(dt, time) {
    forgeLight.intensity = 12 + Math.sin(time * 8.5) * 2.5 + Math.cos(time * 13) * 1.2;
    hammerArm.rotation.x = Math.sin(time * 3.8) * 0.55 - 0.35;
  }

  function buyUpgrade(player) {
    if (player.upgradeLevel >= 5) return { ok: false, msg: 'Blade is already at max level!' };
    const cost = getUpgradeCost(player.upgradeLevel);
    if (player.gold < cost) return { ok: false, msg: 'Not enough Ryo.' };
    player.gold -= cost;
    player.upgradeLevel += 1;
    player.condition = 100;
    return { ok: true, msg: `Forged to Lv.${player.upgradeLevel} & sharpened to 100%!` };
  }

  function buyOrEquipWeapon(player, weaponId) {
    const w = WEAPON_CATALOG.find((item) => item.id === weaponId);
    if (!w) return { ok: false, msg: 'Unknown blade.' };
    if (player.ownedWeapons.includes(weaponId)) {
      player.weaponId = weaponId;
      player.updateBladeVisuals();
      return { ok: true, msg: `Equipped ${w.name}.` };
    }
    if (player.gold < w.price) return { ok: false, msg: 'Not enough Ryo.' };
    player.gold -= w.price;
    player.ownedWeapons.push(weaponId);
    player.weaponId = weaponId;
    player.condition = 100;
    player.updateBladeVisuals();
    return { ok: true, msg: `Purchased & equipped ${w.name}!` };
  }

  function buySupply(player, type) {
    if (type === 'choji_oil') {
      if (player.gold < SHOP_PRICES.chojiOil) return { ok: false, msg: 'Not enough Ryo.' };
      player.gold -= SHOP_PRICES.chojiOil;
      player.chojiOil += 1;
      return { ok: true, msg: 'Bought 1 Choji Oil.' };
    }
    if (type === 'onigiri') {
      if (player.gold < SHOP_PRICES.onigiri) return { ok: false, msg: 'Not enough Ryo.' };
      player.gold -= SHOP_PRICES.onigiri;
      player.onigiri += 1;
      return { ok: true, msg: 'Bought 1 Onigiri.' };
    }
    return { ok: false, msg: 'Invalid item.' };
  }

  return {
    pos: new THREE.Vector3(SMITH_POS.x, baseY, SMITH_POS.z),
    update,
    buyUpgrade,
    buyOrEquipWeapon,
    buySupply,
  };
}
