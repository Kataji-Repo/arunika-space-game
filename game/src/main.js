// ARUNIKA: the entry point. One clear job: wire the canvas, the input, the sound and the
// world together, run the frame loop, and switch between the title, play, pause, game-over
// and victory screens. With ?shot=1..4 in the URL it stages a fixed screenshot scene instead
// of starting the title screen.
import { World, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotMode = shot !== null;
if (shotMode) stageShot(shot, world);

let last = performance.now();
let elapsed = 0;
let lastScreen = world.state.screen;

window.addEventListener('resize', () => renderer.resize());

function announceScreen() {
  if (world.state.screen === lastScreen) return;
  lastScreen = world.state.screen;
  const lines = {
    title: 'ARUNIKA — Penjelajah Sabuk Asteroid. Klik atau tekan Enter untuk memulai.',
    play: 'Misi berjalan.',
    over: 'Misi berakhir.',
    win: 'Ekspedisi selesai. Ketiga artefak kuno ditemukan.',
  };
  statusEl.textContent = lines[world.state.screen] || '';
}

function handleKeys() {
  if (input.anyGesture) sounds.unlock();
  if (input.wasPressed('m')) sounds.setMuted(!sounds.muted);
  if (input.wasPressed('l') && world.state.screen === SCREEN_PLAY) world.logOpen = !world.logOpen;
  if (input.wasPressed('p') && world.state.screen === SCREEN_PLAY) {
    world.state.paused = !world.state.paused;
    world.addMessage(world.state.paused ? 'Jeda — tekan P untuk lanjut.' : 'Lanjut!', 'info', 2);
  }
  if (input.wasPressed('r') && world.state.screen !== SCREEN_TITLE) world.startMission();
  if (world.state.screen === SCREEN_TITLE && (input.wasPressed('enter') || input.mouse.clicked)) {
    sounds.unlock();
    world.startMission();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shotMode) {
    handleKeys();
    if (world.state.screen === SCREEN_PLAY && !world.state.paused) {
      const aim = renderer.screenToWorld(input.mouse.x, input.mouse.y, world.camera);
      world.step(dt, input, aim, sounds);
    } else if (world.state.screen === SCREEN_TITLE) {
      // A slow cinematic pan across the map behind the title.
      world.camera.x = 3000 + Math.cos(elapsed * 0.05) * 800;
      world.camera.y = 2000 + Math.sin(elapsed * 0.04) * 500;
      world.camera.zoom = 0.55;
      world.camera.targetZoom = 0.55;
    }
    announceScreen();
  }
  renderer.draw(world, input, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
