import * as THREE from 'three';
import { sound } from './audio.js';

const SHOTS = [
  {
    duration: 14.5,
    audio: 'cutscene_1',
    startPos: new THREE.Vector3(-12, 8.5, 62),
    endPos: new THREE.Vector3(7, 5.2, 54),
    startLook: new THREE.Vector3(0, 8, 86),
    endLook: new THREE.Vector3(0, 2.2, 58),
    caption: 'War has engulfed the provinces of Japan. Behind these allied gates, Miyamoto Musashi readies his blade for the long march north.',
  },
  {
    duration: 15.5,
    audio: 'cutscene_2',
    startPos: new THREE.Vector3(-16, 11, 44),
    endPos: new THREE.Vector3(14, 9.5, -14),
    startLook: new THREE.Vector3(0, 2.2, 16),
    endLook: new THREE.Vector3(-4, 2.5, -36),
    caption: 'Between him and the enemy stronghold lie misty bamboo groves, forgotten shrines, and roaming warbands eager to claim a ronin’s head.',
  },
  {
    duration: 16.8,
    audio: 'cutscene_3',
    startPos: new THREE.Vector3(9, 7.5, -36),
    endPos: new THREE.Vector3(0, 6.2, -48),
    startLook: new THREE.Vector3(0, 14, -175),
    endLook: new THREE.Vector3(0, 24, -182),
    caption: 'Every region cleared brings him closer to the distant enemy castle. Maintain your steel, watch the shadows, and break the Gatekeeper’s line.',
  },
];

export function createCutscene(camera, ui) {
  let active = false;
  let elapsed = 0;
  let finished = false;
  let onComplete = null;
  let currentShot = -1;

  const totalDuration = SHOTS.reduce((s, sh) => s + sh.duration, 0);

  function start(callback) {
    active = true;
    elapsed = 0;
    finished = false;
    currentShot = -1;
    onComplete = callback;
    ui.showCutscene();
  }

  function skip() {
    if (!active) return;
    active = false;
    finished = true;
    sound.stopVoice();
    ui.hideCutscene();
    if (onComplete) onComplete();
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;

    if (elapsed >= totalDuration) {
      if (!finished) {
        finished = true;
        ui.showBeginButton();
      }
      // Slowly drift over the distant castle view while waiting for player
      const last = SHOTS[SHOTS.length - 1];
      camera.position.copy(last.endPos);
      camera.position.x += Math.sin(elapsed * 0.25) * 2.2;
      camera.lookAt(last.endLook);
      return;
    }

    let acc = 0;
    for (let i = 0; i < SHOTS.length; i++) {
      const sh = SHOTS[i];
      if (elapsed <= acc + sh.duration) {
        if (i !== currentShot) {
          currentShot = i;
          ui.setCaption(sh.caption);
          sound.playVoice(sh.audio);
        }
        const rawT = (elapsed - acc) / sh.duration;
        // Smooth ease-in-out
        const t = rawT * rawT * (3 - 2 * rawT);
        camera.position.lerpVectors(sh.startPos, sh.endPos, t);
        const look = new THREE.Vector3().lerpVectors(sh.startLook, sh.endLook, t);
        camera.lookAt(look);
        break;
      }
      acc += sh.duration;
    }
  }

  function replayCurrentAudio() {
    if (active && currentShot >= 0 && SHOTS[currentShot]) {
      sound.playVoice(SHOTS[currentShot].audio);
    }
  }

  return {
    start,
    skip,
    update,
    replayCurrentAudio,
    isActive: () => active,
  };
}
