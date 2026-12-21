import * as THREE from 'three';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createCombatSystem } from './combat.js';
import { createEnemies } from './enemies.js';
import { createBoss } from './boss.js';
import { createWeaponsmith } from './smith.js';
import { createCutscene } from './cutscene.js';
import { createUI } from './ui.js';
import { sound } from './audio.js';

const container = document.getElementById('game-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.2, 420);

const ui = createUI(camera);
const world = createWorld(scene);
const player = createPlayer(scene);
const combat = createCombatSystem(scene, ui);
const enemies = createEnemies(scene);
const boss = createBoss(scene);
const smith = createWeaponsmith(scene, world.colliders);
const cutscene = createCutscene(camera, ui);

// Game state: 'cutscene' | 'playing' | 'smith' | 'paused' | 'victory' | 'defeat'
let mode = 'cutscene';
const keys = {};
let isPointerLocked = false;
let activeInteract = null;
let draggingFallback = false;
let lastMouseX = null;
let lastMouseY = null;
const controlSettings = {
  sensitivity: 1.0,
  invertY: false,
};
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const mobileControlsEl = document.getElementById('mobile-controls');
const joystickZone = document.getElementById('joystick-zone');
const joystickKnob = document.getElementById('joystick-knob');
const mbtnAttack = document.getElementById('mbtn-attack');
const mbtnHeavy = document.getElementById('mbtn-heavy');
const mbtnBlock = document.getElementById('mbtn-block');
const mbtnRoll = document.getElementById('mbtn-roll');
const mbtnSprint = document.getElementById('mbtn-sprint');
const mbtnInteract = document.getElementById('mbtn-interact');
const slotOnigiri = document.getElementById('slot-onigiri');
const slotOil = document.getElementById('slot-oil');

if (isTouchDevice && mobileControlsEl) {
  mobileControlsEl.classList.remove('hidden');
}

function requestPointerLockSafe() {
  if (mode !== 'playing' || isTouchDevice) return;
  try {
    if (document.pointerLockElement !== renderer.domElement && renderer.domElement.requestPointerLock) {
      renderer.domElement.requestPointerLock();
    }
  } catch {
    // Fallback drag-to-orbit works if pointer lock is blocked
  }
}

function exitPointerLockSafe() {
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
}

function enterGameplay() {
  mode = 'playing';
  sound.unlock();
  ui.setLockHint(false);
  ui.showToast('Level 1: Path to the Enemy Castle');
  ui.showDialogue('Miyamoto Musashi', 'The road north is long. I must keep my steel clean.', 4200, { key: 'musashi_start' });
  requestPointerLockSafe();
}

function openShop() {
  mode = 'smith';
  exitPointerLockSafe();
  ui.setLockHint(false);
  ui.showDialogue('Master Weaponsmith', 'Steel remembers every battle. Bring me Ryo, and I will forge it anew.', 4500, { key: 'smith_greet' });
  ui.openSmith(player, smith);
}

function closeShop() {
  mode = 'playing';
  ui.closeSmith();
  requestPointerLockSafe();
}

function pauseGame() {
  if (mode !== 'playing') return;
  mode = 'paused';
  for (const k of Object.keys(keys)) keys[k] = false;
  player.blocking = false;
  exitPointerLockSafe();
  ui.setLockHint(false);
  ui.openPause();
}

function resumeGame() {
  if (mode !== 'paused') return;
  mode = 'playing';
  ui.closePause();
  requestPointerLockSafe();
}

function quitToTitle() {
  sound.stopVoice();
  ui.closePause();
  ui.closeSmith();
  ui.hideEndScreen();
  exitPointerLockSafe();
  for (const k of Object.keys(keys)) keys[k] = false;
  player.reset();
  enemies.reset();
  boss.reset();
  for (const p of world.pickups) {
    p.collected = false;
    p.mesh.visible = true;
  }
  mode = 'cutscene';
  cutscene.start(enterGameplay);
}

function restartGame() {
  ui.hideEndScreen();
  player.reset();
  enemies.reset();
  boss.reset();
  // Respawn hidden world pickups cleanly
  for (const p of world.pickups) {
    p.collected = false;
    p.mesh.visible = true;
  }
  ui.el.hud.classList.remove('hidden');
  mode = 'playing';
  ui.showToast('New journey begun. Forge ahead!');
  requestPointerLockSafe();
}

function findInteraction() {
  const smithDist = Math.hypot(player.pos.x - smith.pos.x, player.pos.z - smith.pos.z);
  if (smithDist < 4.8) {
    return { kind: 'smith', label: 'Talk to Weaponsmith' };
  }
  let closest = null;
  let bestDist = 2.9;
  for (const p of world.pickups) {
    if (p.collected) continue;
    const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
    if (d < bestDist) {
      bestDist = d;
      closest = p;
    }
  }
  if (closest) {
    return { kind: 'pickup', pickup: closest, label: `Pick up ${closest.label}` };
  }
  return null;
}

function handleInteract() {
  if (!activeInteract) return;
  if (activeInteract.kind === 'smith') {
    openShop();
  } else if (activeInteract.kind === 'pickup') {
    const p = activeInteract.pickup;
    p.collected = true;
    p.mesh.visible = false;
    sound.pickup();
    if (p.type === 'choji_oil') {
      player.chojiOil += 1;
      ui.showToast('Found Choji Oil! Press [C] to clean your blade.');
    } else {
      player.onigiri += 1;
      ui.showToast('Found Onigiri! Press [H] to restore HP.');
    }
  }
}

// Button listeners
ui.el.btnSkip.addEventListener('click', () => cutscene.skip());
ui.el.btnBegin.addEventListener('click', () => cutscene.skip());
ui.el.btnCloseSmith.addEventListener('click', () => closeShop());
ui.el.btnRestart.addEventListener('click', () => restartGame());
ui.el.btnPause.addEventListener('click', () => pauseGame());
ui.el.btnResume.addEventListener('click', () => resumeGame());
ui.el.btnToggleControls.addEventListener('click', () => ui.toggleControlSettings());
ui.el.btnQuit.addEventListener('click', () => quitToTitle());
ui.el.settingSensitivity.addEventListener('input', (e) => {
  controlSettings.sensitivity = parseFloat(e.target.value);
  ui.el.sensValue.textContent = `${controlSettings.sensitivity.toFixed(1)}×`;
});
ui.el.settingInvertY.addEventListener('change', (e) => {
  controlSettings.invertY = e.target.checked;
});
ui.el.settingMute.addEventListener('change', (e) => {
  sound.setMuted(e.target.checked);
});

// Pointer Lock events
document.addEventListener('pointerlockchange', () => {
  isPointerLocked = document.pointerLockElement === renderer.domElement;
  lastMouseX = null;
  lastMouseY = null;
  ui.setLockHint(mode === 'playing' && !isPointerLocked);
});

window.addEventListener('mousemove', (e) => {
  if (mode !== 'playing' || isTouchDevice) return;
  const sens = controlSettings.sensitivity;
  const ySign = controlSettings.invertY ? -1 : 1;

  if (isPointerLocked) {
    player.camYaw -= e.movementX * 0.0028 * sens;
    player.camPitch = Math.max(-0.08, Math.min(0.68, player.camPitch + e.movementY * 0.0022 * sens * ySign));
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    return;
  }

  // Smooth free-look fallback when Pointer Lock isn't active (works while moving with WASD!)
  if (lastMouseX !== null && lastMouseY !== null) {
    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    if (Math.abs(dx) < 120 && Math.abs(dy) < 120) {
      player.camYaw -= dx * 0.0032 * sens;
      player.camPitch = Math.max(-0.08, Math.min(0.68, player.camPitch + dy * 0.0024 * sens * ySign));
    }
  }
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

renderer.domElement.addEventListener('mousedown', (e) => {
  if (mode !== 'playing') return;
  if (!isPointerLocked) {
    requestPointerLockSafe();
    if (e.button === 1) draggingFallback = true;
  }
  if (e.button === 0) {
    combat.startAttack(player, 'light');
  } else if (e.button === 2) {
    combat.startAttack(player, 'heavy');
  }
});

window.addEventListener('mouseup', () => {
  draggingFallback = false;
});

window.addEventListener('keydown', (e) => {
  if (e.repeat && ['Space', 'KeyE', 'KeyH', 'KeyC', 'Digit1', 'Digit2', 'KeyQ', 'KeyF'].includes(e.code)) return;
  keys[e.code] = true;

  if (mode === 'cutscene') {
    if (e.code === 'Space' || e.code === 'Enter') cutscene.skip();
    return;
  }

  if (mode === 'smith') {
    if (e.code === 'KeyE' || e.code === 'Escape') closeShop();
    return;
  }

  if (mode === 'paused') {
    if (e.code === 'KeyP' || e.code === 'Escape') resumeGame();
    return;
  }

  if (mode !== 'playing') return;

  if (e.code === 'KeyP' || e.code === 'Escape') {
    pauseGame();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    player.startRoll(keys);
  } else if (e.code === 'KeyQ' || e.code === 'KeyF') {
    player.blocking = true;
    player.parryWindow = 0.24;
  } else if (e.code === 'KeyH' || e.code === 'Digit1') {
    const res = player.eatOnigiri();
    ui.showToast(res.msg);
    if (res.ok) {
      sound.heal();
      ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `+${res.heal} HP`, 'heal');
    }
  } else if (e.code === 'KeyC' || e.code === 'Digit2') {
    const res = player.applyChojiOil();
    ui.showToast(res.msg);
    if (res.ok) {
      sound.oil();
      ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), 'CLEANED!', 'oil');
    }
  } else if (e.code === 'KeyE') {
    handleInteract();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyQ' || e.code === 'KeyF') {
    player.blocking = false;
  }
});

// Tappable quick slots (works great on both mobile & desktop)
slotOnigiri.addEventListener('click', () => {
  if (mode !== 'playing') return;
  const res = player.eatOnigiri();
  ui.showToast(res.msg);
  if (res.ok) {
    sound.heal();
    ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `+${res.heal} HP`, 'heal');
  }
});
slotOil.addEventListener('click', () => {
  if (mode !== 'playing') return;
  const res = player.applyChojiOil();
  ui.showToast(res.msg);
  if (res.ok) {
    sound.oil();
    ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), 'CLEANED!', 'oil');
  }
});

// Virtual thumbstick for mobile movement
let joyTouchId = null;
const joyMaxR = 40;
function updateJoystick(clientX, clientY) {
  const rect = joystickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > joyMaxR) {
    dx = (dx / dist) * joyMaxR;
    dy = (dy / dist) * joyMaxR;
  }
  joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  keys._joyX = dx / joyMaxR;
  keys._joyY = dy / joyMaxR;
}
function resetJoystick() {
  joyTouchId = null;
  keys._joyX = 0;
  keys._joyY = 0;
  joystickKnob.style.transform = 'translate(-50%, -50%)';
}
joystickZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (joyTouchId !== null) return;
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoystick(t.clientX, t.clientY);
}, { passive: false });
joystickZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) updateJoystick(t.clientX, t.clientY);
  }
}, { passive: false });
joystickZone.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) resetJoystick();
  }
});
joystickZone.addEventListener('touchcancel', resetJoystick);

// Touch camera drag on canvas (multi-touch safe while moving with thumbstick!)
let camTouchId = null;
let camLastX = 0;
let camLastY = 0;
renderer.domElement.addEventListener('touchstart', (e) => {
  if (mode !== 'playing' || camTouchId !== null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) continue;
    camTouchId = t.identifier;
    camLastX = t.clientX;
    camLastY = t.clientY;
    break;
  }
}, { passive: true });
renderer.domElement.addEventListener('touchmove', (e) => {
  if (mode !== 'playing' || camTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) {
      e.preventDefault();
      const dx = t.clientX - camLastX;
      const dy = t.clientY - camLastY;
      camLastX = t.clientX;
      camLastY = t.clientY;
      const sens = controlSettings.sensitivity;
      const ySign = controlSettings.invertY ? -1 : 1;
      player.camYaw -= dx * 0.0062 * sens;
      player.camPitch = Math.max(-0.08, Math.min(0.68, player.camPitch + dy * 0.0046 * sens * ySign));
    }
  }
}, { passive: false });
renderer.domElement.addEventListener('touchend', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) camTouchId = null;
  }
});
renderer.domElement.addEventListener('touchcancel', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === camTouchId) camTouchId = null;
  }
});

// Mobile action buttons
mbtnAttack.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (mode === 'playing') combat.startAttack(player, 'light');
}, { passive: false });
mbtnHeavy.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (mode === 'playing') combat.startAttack(player, 'heavy');
}, { passive: false });
mbtnRoll.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (mode === 'playing') player.startRoll(keys);
}, { passive: false });
mbtnBlock.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (mode === 'playing') {
    player.blocking = true;
    player.parryWindow = 0.24;
    mbtnBlock.classList.add('active');
  }
}, { passive: false });
mbtnBlock.addEventListener('touchend', () => {
  player.blocking = false;
  mbtnBlock.classList.remove('active');
});
mbtnBlock.addEventListener('touchcancel', () => {
  player.blocking = false;
  mbtnBlock.classList.remove('active');
});
mbtnSprint.addEventListener('touchstart', (e) => {
  e.preventDefault();
  keys._sprintToggle = !keys._sprintToggle;
  mbtnSprint.classList.toggle('active', !!keys._sprintToggle);
}, { passive: false });
mbtnInteract.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (mode === 'playing') handleInteract();
}, { passive: false });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Gamepad support (Xbox & PlayStation standard mapping)
let prevPadButtons = [];
let padBlocking = false;
window.addEventListener('gamepadconnected', (e) => {
  ui.showToast(`Controller connected: ${e.gamepad.id.split('(')[0].trim()}`);
});
window.addEventListener('gamepaddisconnected', () => {
  keys._joyX = 0;
  keys._joyY = 0;
  if (padBlocking) {
    player.blocking = false;
    padBlocking = false;
  }
  ui.showToast('Controller disconnected');
});

function pollGamepad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = Array.from(pads).find((p) => p && p.connected);
  if (!gp) return;

  const justPressed = (idx) => !!gp.buttons[idx]?.pressed && !prevPadButtons[idx];
  const isHeld = (idx) => !!gp.buttons[idx]?.pressed;
  const dz = (v) => (Math.abs(v) < 0.16 ? 0 : v);

  // Start / Options toggles Pause/Resume
  if (justPressed(9)) {
    if (mode === 'playing') pauseGame();
    else if (mode === 'paused') resumeGame();
    else if (mode === 'cutscene') cutscene.skip();
  } else if (mode === 'cutscene' && (justPressed(0) || justPressed(1))) {
    sound.unlock();
    cutscene.skip();
  } else if (mode === 'smith' && justPressed(1)) {
    closeShop();
  } else if ((mode === 'victory' || mode === 'defeat') && justPressed(0)) {
    restartGame();
  } else if (mode === 'playing') {
    // Left stick movement (only override if touch joystick isn't active)
    if (joyTouchId === null) {
      keys._joyX = dz(gp.axes[0] || 0);
      keys._joyY = dz(gp.axes[1] || 0);
    }

    // Right stick orbit camera
    const rx = dz(gp.axes[2] || 0);
    const ry = dz(gp.axes[3] || 0);
    if (rx !== 0 || ry !== 0) {
      const sens = controlSettings.sensitivity;
      const ySign = controlSettings.invertY ? -1 : 1;
      player.camYaw -= rx * 2.4 * sens * dt;
      player.camPitch = Math.max(-0.08, Math.min(0.68, player.camPitch + ry * 1.8 * sens * ySign * dt));
    }

    // Sprint toggle on L3
    if (justPressed(10)) {
      keys._sprintToggle = !keys._sprintToggle;
    }
    // Light Attack: RB/R1 or X/Square
    if (justPressed(5) || justPressed(2)) {
      sound.unlock();
      combat.startAttack(player, 'light');
    }
    // Heavy Attack: RT/R2 or Y/Triangle
    if (justPressed(7) || justPressed(3)) {
      sound.unlock();
      combat.startAttack(player, 'heavy');
    }
    // Dodge / Roll: B/Circle
    if (justPressed(1)) {
      player.startRoll(keys);
    }
    // Interact: A/Cross
    if (justPressed(0)) {
      sound.unlock();
      handleInteract();
    }
    // Block / Parry: LB/L1 or LT/L2
    const blkHeld = isHeld(4) || isHeld(6);
    if (blkHeld && !padBlocking) {
      padBlocking = true;
      player.blocking = true;
      player.parryWindow = 0.24;
    } else if (!blkHeld && padBlocking) {
      padBlocking = false;
      player.blocking = false;
    }
    // D-Pad Left: Onigiri | D-Pad Right: Choji Oil
    if (justPressed(14)) {
      const res = player.eatOnigiri();
      ui.showToast(res.msg);
      if (res.ok) {
        sound.heal();
        ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `+${res.heal} HP`, 'heal');
      }
    }
    if (justPressed(15)) {
      const res = player.applyChojiOil();
      ui.showToast(res.msg);
      if (res.ok) {
        sound.oil();
        ui.spawnFloatingText(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), 'CLEANED!', 'oil');
      }
    }
  }

  prevPadButtons = gp.buttons.map((b) => !!b.pressed);
}

// Start with intro cutscene (also unlock narration MP3 on first gesture if autoplay blocked)
cutscene.start(enterGameplay);
const unlockOnce = () => {
  sound.unlock();
  if (mode === 'cutscene') cutscene.replayCurrentAudio();
  window.removeEventListener('pointerdown', unlockOnce);
  window.removeEventListener('keydown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce);
window.addEventListener('keydown', unlockOnce);

const clock = new THREE.Clock();
let totalTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  totalTime += dt;

  pollGamepad(dt);
  world.update(dt, totalTime);
  smith.update(dt, totalTime);
  combat.updateParticles(dt);

  if (mode === 'cutscene') {
    cutscene.update(dt);
    // Keep Musashi grounded at spawn gate during intro
    player.mesh.position.copy(player.pos);
    player.mesh.rotation.y = player.facingYaw;
  } else if (mode === 'playing') {
    player.update(dt, keys, world.colliders, camera, true);
    const targets = [...enemies.list, boss];
    combat.updatePlayerAttack(dt, player, targets, world);
    const nearbyCount = enemies.update(dt, player, combat, camera, world.colliders, (speaker, pos) => {
      sound.alertShout();
      ui.showDialogue(speaker, 'OI! ENEMY IS THERE!', 3000, { key: 'enemy_alert', scream: true });
      ui.spawnFloatingText(pos.clone().add(new THREE.Vector3(0, 2.5, 0)), '!', 'heavy');
    });
    const wasBossEngaged = boss.engaged;
    boss.update(dt, player, combat, totalTime);
    if (!wasBossEngaged && boss.engaged) {
      sound.bossEngaged();
      ui.showDialogue('Kuroda the Gatekeeper', 'Turn back, ronin! None cross this bridge toward my lord’s castle!', 4600, { key: 'boss_intro' });
    }

    activeInteract = findInteraction();
    ui.setInteractPrompt(activeInteract ? activeInteract.label : null);
    if (mbtnInteract) mbtnInteract.classList.toggle('hidden', !activeInteract);
    ui.updateHUD(player, boss, nearbyCount);
    ui.drawMinimap(player, enemies.list, boss, smith, world);
    ui.updateFloatingTexts(dt);

    if (!boss.alive) {
      mode = 'victory';
      sound.victory();
      ui.showDialogue('Kuroda the Gatekeeper', 'Impossible... the road to the castle lies open...', 4500, { key: 'boss_defeat' });
      exitPointerLockSafe();
      ui.setLockHint(false);
      ui.showEndScreen(true, player);
    } else if (player.hp <= 0) {
      mode = 'defeat';
      exitPointerLockSafe();
      ui.setLockHint(false);
      ui.showEndScreen(false, player);
    }
  } else if (mode === 'smith') {
    ui.updateFloatingTexts(dt);
  }

  renderer.render(scene, camera);
}

animate();
