import * as THREE from 'three';
import { WEAPON_CATALOG } from './player.js';
import { SHOP_PRICES, getUpgradeCost } from './smith.js';
import { sound } from './audio.js';

export function createUI(camera) {
  const el = {
    cutsceneOverlay: document.getElementById('cutscene-overlay'),
    cutsceneCaption: document.getElementById('cutscene-caption'),
    captionText: document.getElementById('caption-text'),
    btnSkip: document.getElementById('btn-skip-cutscene'),
    btnBegin: document.getElementById('btn-begin-journey'),

    hud: document.getElementById('hud'),
    hpFill: document.getElementById('hp-fill'),
    hpText: document.getElementById('hp-text'),
    bladeFill: document.getElementById('blade-fill'),
    bladeText: document.getElementById('blade-text'),
    weaponName: document.getElementById('weapon-name'),
    rustBadge: document.getElementById('rust-badge'),
    goldText: document.getElementById('gold-text'),
    enemyCount: document.getElementById('enemy-count'),

    onigiriCount: document.getElementById('onigiri-count'),
    oilCount: document.getElementById('oil-count'),
    interactPrompt: document.getElementById('interact-prompt'),
    interactText: document.getElementById('interact-text'),

    bossHud: document.getElementById('boss-hud'),
    bossName: document.getElementById('boss-name'),
    bossHpText: document.getElementById('boss-hp-text'),
    bossHpFill: document.getElementById('boss-hp-fill'),

    lockHint: document.getElementById('lock-hint'),
    floatingLayer: document.getElementById('floating-layer'),
    toastContainer: document.getElementById('toast-container'),

    smithModal: document.getElementById('smith-modal'),
    smithGoldText: document.getElementById('smith-gold-text'),
    smithUpgradeCard: document.getElementById('smith-upgrade-card'),
    smithSuppliesList: document.getElementById('smith-supplies-list'),
    smithWeaponsList: document.getElementById('smith-weapons-list'),
    btnCloseSmith: document.getElementById('btn-close-smith'),

    btnPause: document.getElementById('btn-pause'),
    pauseModal: document.getElementById('pause-modal'),
    btnResume: document.getElementById('btn-resume'),
    btnToggleControls: document.getElementById('btn-toggle-controls'),
    controlSettingsPanel: document.getElementById('control-settings-panel'),
    settingSensitivity: document.getElementById('setting-sensitivity'),
    sensValue: document.getElementById('sens-value'),
    settingInvertY: document.getElementById('setting-invert-y'),
    settingMute: document.getElementById('setting-mute'),
    minimapCanvas: document.getElementById('minimap-canvas'),
    dialogueBar: document.getElementById('dialogue-bar'),
    dialogueSpeaker: document.getElementById('dialogue-speaker'),
    dialogueText: document.getElementById('dialogue-text'),

    endOverlay: document.getElementById('end-overlay'),
    endStamp: document.getElementById('end-stamp'),
    endTitle: document.getElementById('end-title'),
    endSubtitle: document.getElementById('end-subtitle'),
    endStats: document.getElementById('end-stats'),
    btnRestart: document.getElementById('btn-restart'),
  };

  const floatingItems = [];

  function showCutscene() {
    el.cutsceneOverlay.classList.remove('hidden');
    el.hud.classList.add('hidden');
    el.btnSkip.classList.remove('hidden');
    el.btnBegin.classList.add('hidden');
    el.cutsceneCaption.classList.remove('hidden');
  }

  function setCaption(text) {
    el.captionText.textContent = text;
    el.cutsceneCaption.classList.remove('hidden');
  }

  function showBeginButton() {
    el.btnSkip.classList.add('hidden');
    el.btnBegin.classList.remove('hidden');
  }

  function hideCutscene() {
    el.cutsceneOverlay.classList.add('hidden');
    el.hud.classList.remove('hidden');
  }

  function setLockHint(show) {
    el.lockHint.classList.toggle('hidden', !show);
  }

  function setInteractPrompt(label) {
    if (!label) {
      el.interactPrompt.classList.add('hidden');
    } else {
      el.interactText.textContent = label;
      el.interactPrompt.classList.remove('hidden');
    }
  }

  let dialogueTimeout = null;

  function showDialogue(speaker, text, durationMs = 4200) {
    if (!el.dialogueBar) return;
    el.dialogueSpeaker.textContent = speaker;
    el.dialogueText.textContent = `“${text}”`;
    el.dialogueBar.classList.remove('hidden');
    sound.speak(speaker, text);
    clearTimeout(dialogueTimeout);
    dialogueTimeout = setTimeout(() => {
      el.dialogueBar.classList.add('hidden');
    }, durationMs);
  }

  function showToast(text) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = text;
    el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.transition = 'opacity 0.35s ease';
      div.style.opacity = '0';
      setTimeout(() => div.remove(), 360);
    }, 2200);
  }

  function spawnFloatingText(worldPos, text, kind = 'normal') {
    const node = document.createElement('div');
    node.className = `dmg-num ${kind}`;
    node.textContent = text;
    el.floatingLayer.appendChild(node);
    floatingItems.push({
      node,
      worldPos: worldPos.clone(),
      life: 0.9,
      maxLife: 0.9,
      driftY: 1.25,
    });
  }

  function updateFloatingTexts(dt) {
    for (let i = floatingItems.length - 1; i >= 0; i--) {
      const f = floatingItems[i];
      f.life -= dt;
      if (f.life <= 0) {
        f.node.remove();
        floatingItems.splice(i, 1);
        continue;
      }
      f.worldPos.y += f.driftY * dt;
      const proj = f.worldPos.clone().project(camera);
      if (proj.z > 1) {
        f.node.style.opacity = '0';
        continue;
      }
      const x = (proj.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-proj.y * 0.5 + 0.5) * window.innerHeight;
      f.node.style.left = `${x}px`;
      f.node.style.top = `${y}px`;
      f.node.style.opacity = `${Math.min(1, (f.life / f.maxLife) * 1.4)}`;
    }
  }

  function updateHUD(player, boss, nearbyEnemies) {
    const hpPct = (player.hp / player.maxHp) * 100;
    el.hpFill.style.width = `${hpPct}%`;
    el.hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;

    const cond = Math.round(player.condition);
    el.bladeFill.style.width = `${cond}%`;
    el.bladeText.textContent = `${cond}%`;
    el.bladeFill.classList.toggle('worn', cond >= 25 && cond < 50);
    el.bladeFill.classList.toggle('rusted', cond < 25);
    el.rustBadge.classList.toggle('hidden', cond >= 50);
    el.rustBadge.textContent = cond <= 0 ? 'DULLED' : 'RUSTED';

    el.weaponName.textContent = `${player.getWeapon().name} Lv.${player.upgradeLevel}`;
    el.goldText.textContent = `${player.gold} Ryo`;
    el.onigiriCount.textContent = `x${player.onigiri}`;
    el.oilCount.textContent = `x${player.chojiOil}`;
    el.enemyCount.textContent = nearbyEnemies > 0 ? `Enemies nearby: ${nearbyEnemies}` : 'Path clear ahead';

    if (boss.alive && boss.engaged) {
      el.bossHud.classList.remove('hidden');
      el.bossName.textContent = boss.name;
      el.bossHpText.textContent = `${Math.ceil(boss.hp)}/${boss.maxHp}`;
      el.bossHpFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    } else {
      el.bossHud.classList.add('hidden');
    }
  }

  function renderSmithModal(player, smith, onRefresh) {
    el.smithGoldText.textContent = `${player.gold} Ryo`;

    // Upgrade card
    const isMax = player.upgradeLevel >= 5;
    const upCost = getUpgradeCost(player.upgradeLevel);
    el.smithUpgradeCard.innerHTML = `
      <div class="smith-item-info">
        <span class="smith-item-name">Upgrade ${player.getWeapon().name} (Lv.${player.upgradeLevel}${isMax ? ' MAX' : ` → ${player.upgradeLevel + 1}`})</span>
        <span class="smith-item-desc">+6 base damage, slower wear, &amp; restores blade to 100%.</span>
      </div>
      <button class="smith-btn" id="btn-smith-upgrade" ${isMax || player.gold < upCost ? 'disabled' : ''}>
        ${isMax ? 'Maxed' : `${upCost} Ryo`}
      </button>
    `;
    const upBtn = document.getElementById('btn-smith-upgrade');
    if (upBtn) {
      upBtn.onclick = () => {
        const res = smith.buyUpgrade(player);
        if (res.ok) sound.forge();
        showToast(res.msg);
        onRefresh();
      };
    }

    // Supplies
    el.smithSuppliesList.innerHTML = `
      <div class="smith-item">
        <div class="smith-item-info">
          <span class="smith-item-name">Choji Oil <small style="color:#b8aa92">(Have: ${player.chojiOil})</small></span>
          <span class="smith-item-desc">Cleans rust &amp; restores blade to 100%. [C]</span>
        </div>
        <button class="smith-btn" id="btn-buy-oil" ${player.gold < SHOP_PRICES.chojiOil ? 'disabled' : ''}>${SHOP_PRICES.chojiOil} Ryo</button>
      </div>
      <div class="smith-item">
        <div class="smith-item-info">
          <span class="smith-item-name">Onigiri <small style="color:#b8aa92">(Have: ${player.onigiri})</small></span>
          <span class="smith-item-desc">Rice ball that restores +40 HP. [H]</span>
        </div>
        <button class="smith-btn" id="btn-buy-onigiri" ${player.gold < SHOP_PRICES.onigiri ? 'disabled' : ''}>${SHOP_PRICES.onigiri} Ryo</button>
      </div>
    `;
    document.getElementById('btn-buy-oil').onclick = () => {
      const res = smith.buySupply(player, 'choji_oil');
      if (res.ok) sound.pickup();
      showToast(res.msg);
      onRefresh();
    };
    document.getElementById('btn-buy-onigiri').onclick = () => {
      const res = smith.buySupply(player, 'onigiri');
      if (res.ok) sound.pickup();
      showToast(res.msg);
      onRefresh();
    };

    // Weapons
    el.smithWeaponsList.innerHTML = '';
    for (const w of WEAPON_CATALOG) {
      const owned = player.ownedWeapons.includes(w.id);
      const equipped = player.weaponId === w.id;
      const row = document.createElement('div');
      row.className = 'smith-item';
      row.innerHTML = `
        <div class="smith-item-info">
          <span class="smith-item-name">${w.name} <small style="color:#e0b354">DMG ${w.baseDamage}</small></span>
          <span class="smith-item-desc">${w.desc}</span>
        </div>
        <button class="smith-btn" ${equipped || (!owned && player.gold < w.price) ? 'disabled' : ''}>
          ${equipped ? 'Equipped' : owned ? 'Equip' : `${w.price} Ryo`}
        </button>
      `;
      row.querySelector('button').onclick = () => {
        const res = smith.buyOrEquipWeapon(player, w.id);
        if (res.ok) sound.forge();
        showToast(res.msg);
        onRefresh();
      };
      el.smithWeaponsList.appendChild(row);
    }
  }

  function openSmith(player, smith) {
    el.smithModal.classList.remove('hidden');
    renderSmithModal(player, smith, () => renderSmithModal(player, smith, () => openSmith(player, smith)));
  }

  function closeSmith() {
    el.smithModal.classList.add('hidden');
  }

  function showEndScreen(victory, player) {
    el.endOverlay.classList.remove('hidden');
    el.hud.classList.add('hidden');
    el.endStamp.textContent = victory ? '勝' : '敗';
    el.endTitle.textContent = victory ? 'Region Cleared' : 'Fallen in Battle';
    el.endSubtitle.textContent = victory
      ? 'Closer to the Enemy Castle'
      : 'The road north awaits another attempt';
    el.endStats.innerHTML = `
      <div>Enemies Defeated: <strong>${player.stats.enemiesDefeated}</strong></div>
      <div>Parries Landed: <strong>${player.stats.parries}</strong></div>
      <div>Choji Oil Used: <strong>${player.stats.oilUsed}</strong></div>
      <div>Ryo Carried: <strong>${player.gold}</strong></div>
    `;
  }

  function hideEndScreen() {
    el.endOverlay.classList.add('hidden');
  }

  function openPause() {
    el.pauseModal.classList.remove('hidden');
    el.controlSettingsPanel.classList.add('hidden');
  }

  function closePause() {
    el.pauseModal.classList.add('hidden');
  }

  function toggleControlSettings() {
    el.controlSettingsPanel.classList.toggle('hidden');
  }

  const mmCtx = el.minimapCanvas ? el.minimapCanvas.getContext('2d') : null;

  function drawMinimap(player, enemies, boss, smith, world) {
    if (!mmCtx) return;
    const w = el.minimapCanvas.width;
    const h = el.minimapCanvas.height;

    const minX = -42;
    const maxX = 42;
    const minZ = -78;
    const maxZ = 76;
    const toX = (wx) => ((wx - minX) / (maxX - minX)) * w;
    const toY = (wz) => ((wz - minZ) / (maxZ - minZ)) * h;

    // Background valley parchment-dark map
    mmCtx.fillStyle = '#1b1612';
    mmCtx.fillRect(0, 0, w, h);

    // Subtle ravine strip at top (bridge area)
    mmCtx.fillStyle = '#253339';
    mmCtx.fillRect(0, toY(-90), w, Math.max(8, toY(-72) - toY(-90)));

    // Road line
    mmCtx.strokeStyle = '#6f583e';
    mmCtx.lineWidth = 7;
    mmCtx.lineCap = 'round';
    mmCtx.beginPath();
    for (let z = 68; z >= -74; z -= 4) {
      const rx = world.roadCenterX(z);
      if (z === 68) mmCtx.moveTo(toX(rx), toY(z));
      else mmCtx.lineTo(toX(rx), toY(z));
    }
    mmCtx.stroke();

    // Allied castle safe zone marker (south)
    mmCtx.fillStyle = '#3b6a94';
    mmCtx.fillRect(toX(-8), toY(68), toX(8) - toX(-8), 6);

    // Weaponsmith forge icon
    mmCtx.fillStyle = '#e0b354';
    mmCtx.fillRect(toX(smith.pos.x) - 3, toY(smith.pos.z) - 3, 6, 6);

    // Patrolling enemies (NO hidden Choji Oil icons on minimap!)
    mmCtx.fillStyle = '#d44535';
    for (const e of enemies) {
      if (!e.alive) continue;
      mmCtx.beginPath();
      mmCtx.arc(toX(e.pos.x), toY(e.pos.z), e.type === 'samurai' ? 3.2 : 2.3, 0, Math.PI * 2);
      mmCtx.fill();
    }

    // Boss diamond marker
    if (boss.alive) {
      const bx = toX(boss.pos.x);
      const by = toY(boss.pos.z);
      mmCtx.fillStyle = '#ff5b42';
      mmCtx.beginPath();
      mmCtx.moveTo(bx, by - 5.5);
      mmCtx.lineTo(bx + 5, by);
      mmCtx.lineTo(bx, by + 5.5);
      mmCtx.lineTo(bx - 5, by);
      mmCtx.closePath();
      mmCtx.fill();
    }

    // Player directional triangle
    const px = toX(player.pos.x);
    const py = toY(player.pos.z);
    mmCtx.save();
    mmCtx.translate(px, py);
    // In world coords, -Z is north (up on map), +X is east (right on map)
    mmCtx.rotate(Math.atan2(Math.sin(player.facingYaw), -Math.cos(player.facingYaw)));
    mmCtx.fillStyle = '#f6eedc';
    mmCtx.strokeStyle = '#120e0b';
    mmCtx.lineWidth = 1.2;
    mmCtx.beginPath();
    mmCtx.moveTo(0, -5.5);
    mmCtx.lineTo(4, 4);
    mmCtx.lineTo(-4, 4);
    mmCtx.closePath();
    mmCtx.fill();
    mmCtx.stroke();
    mmCtx.restore();
  }

  return {
    el,
    showCutscene,
    setCaption,
    showBeginButton,
    hideCutscene,
    setLockHint,
    setInteractPrompt,
    showToast,
    showDialogue,
    spawnFloatingText,
    updateFloatingTexts,
    updateHUD,
    openSmith,
    closeSmith,
    openPause,
    closePause,
    toggleControlSettings,
    drawMinimap,
    showEndScreen,
    hideEndScreen,
  };
}
