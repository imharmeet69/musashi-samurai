import * as THREE from 'three';
import { sound } from './audio.js';

export function createCombatSystem(scene, ui) {
  const particles = [];
  const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  function spawnSparks(pos, color = 0xffcf70, count = 8, speed = 5.5) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sparkGeo, mat);
      m.position.set(pos.x, pos.y + 1.2, pos.z);
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      scene.add(m);
      particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.2 + Math.random() * 3.5, Math.sin(a) * spd),
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.45,
      });
    }
  }

  function startAttack(player, type) {
    if (player.attackType || player.rolling) return;
    player.attackType = type;
    player.attackDuration = type === 'heavy' ? 0.56 : 0.34;
    player.attackTimer = player.attackDuration;
    player.attackHitDone = false;
    if (type === 'light') {
      player.comboStep = (player.comboStep + 1) % 3;
    }
    sound.swing(type === 'heavy');
    // Slight forward lunge
    const fwd = new THREE.Vector3(Math.sin(player.facingYaw), 0, Math.cos(player.facingYaw));
    player.vel.addScaledVector(fwd, type === 'heavy' ? 5.2 : 3.4);
  }

  function applyDamageToPlayer(player, rawDamage, attackerPos) {
    if (player.invulnTimer > 0) return { result: 'dodged' };

    // Parry window: crisp tap right before impact
    if (player.parryWindow > 0) {
      player.stats.parries += 1;
      sound.parry();
      spawnSparks(player.pos, 0xffe880, 14, 7.2);
      ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), 'PARRY!', 'parry');
      if (player.stats.parries === 1) {
        ui.showDialogue('Miyamoto Musashi', 'Your guard is broken.', 2600, { key: 'musashi_parry' });
      }
      return { result: 'parried' };
    }

    if (player.blocking) {
      const reduced = Math.max(2, Math.round(rawDamage * 0.28));
      player.hp = Math.max(0, player.hp - reduced);
      const wear = player.getWearAmount(4.5);
      player.condition = Math.max(0, player.condition - wear);
      sound.block();
      spawnSparks(player.pos, 0xffd299, 7, 4.5);
      ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), `-${reduced} (BLOCK)`, 'player');
      return { result: 'blocked', damage: reduced };
    }

    player.hp = Math.max(0, player.hp - rawDamage);
    player.hurtTimer = 0.25;
    sound.hurt();
    if (attackerPos) {
      const knock = player.pos.clone().sub(attackerPos);
      knock.y = 0;
      if (knock.lengthSq() > 0.001) knock.normalize();
      player.vel.addScaledVector(knock, 7.5);
    }
    spawnSparks(player.pos, 0xc93b2b, 9, 4.8);
    ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${rawDamage}`, 'player');
    return { result: 'hit', damage: rawDamage };
  }

  function updatePlayerAttack(dt, player, targets, world) {
    if (!player.attackType) return;

    player.attackTimer -= dt;
    const progress = 1 - player.attackTimer / player.attackDuration;
    const hitWindow = player.attackType === 'heavy' ? progress >= 0.42 : progress >= 0.32;

    if (hitWindow && !player.attackHitDone) {
      player.attackHitDone = true;
      const isHeavy = player.attackType === 'heavy';
      const range = isHeavy ? 3.8 : 3.25;
      const minDot = isHeavy ? 0.15 : -0.1;
      const fwd = new THREE.Vector3(Math.sin(player.facingYaw), 0, Math.cos(player.facingYaw));

      let hitAny = false;
      for (const target of targets) {
        if (!target.alive) continue;
        const toTarget = target.pos.clone().sub(player.pos);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist > range + target.radius) continue;
        toTarget.normalize();
        if (fwd.dot(toTarget) < minDot) continue;

        const dmg = player.getEffectiveDamage(isHeavy);
        const killed = target.takeDamage(dmg, player.pos, isHeavy ? 10.5 : 5.5);
        hitAny = true;
        sound.hit(isHeavy);

        spawnSparks(target.pos, isHeavy ? 0xffae4a : 0xffe4b5, isHeavy ? 12 : 7, isHeavy ? 7 : 5);
        ui.spawnFloatingText(
          target.pos.clone().add(new THREE.Vector3(0, target.isBoss ? 3.1 : 2.2, 0)),
          `${dmg}${isHeavy ? '!' : ''}`,
          isHeavy ? 'heavy' : 'normal'
        );

        if (killed) {
          player.stats.enemiesDefeated += 1;
          player.gold += target.goldReward;
          ui.showToast(`+${target.goldReward} Ryo`);
          if (Math.random() < (target.isBoss ? 0 : 0.32)) {
            world.spawnDrop('onigiri', target.pos.x + (Math.random() - 0.5) * 1.4, target.pos.z + (Math.random() - 0.5) * 1.4);
          }
        }
      }

      // Blade only wears on actual combat contact (hits or blocks), not empty swings
      if (hitAny) {
        const baseWear = isHeavy ? 6.5 : 3.4;
        const prevCond = player.condition;
        player.condition = Math.max(0, player.condition - player.getWearAmount(baseWear));
        if (prevCond >= 50 && player.condition < 50) {
          ui.showToast('Your blade is rusting! Press [C] to apply Choji Oil.');
          ui.showDialogue('Miyamoto Musashi', 'Rust creeps along the edge. I need Choji Oil.', 4000, { key: 'musashi_rust' });
        } else if (prevCond > 0 && player.condition <= 0) {
          ui.showToast('Blade severely dulled! Damage heavily reduced.');
        }
      }
    }

    if (player.attackTimer <= 0) {
      player.attackType = null;
      player.attackTimer = 0;
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  return {
    startAttack,
    applyDamageToPlayer,
    updatePlayerAttack,
    updateParticles,
    spawnSparks,
  };
}
