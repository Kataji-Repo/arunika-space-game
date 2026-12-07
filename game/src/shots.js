// ARUNIKA: staged screenshot scenes. One clear job: put the real game into a fixed, readable
// frame for each ?shot= — the same seed, the same state, every time, so a screenshot is a
// render of the game's own code and never a composite.
import { SCREEN_PLAY, SCREEN_WIN } from './world.js';

function note(world, time, title, detail) {
  world.state.log.add('note', title, detail, time);
}

function scanAsFound(world, body, time) {
  body.scanned = true;
  world.state.score += 100;
  if (body.resource) world.state.resources[body.resource] += 6;
  world.state.log.add('scan', body.name, `${body.kind} — ${body.blurb}`, time);
}

function dockAsFound(world, station, time) {
  station.scanned = true;
  world.state.log.add('station', station.name, `${station.kind} — ${station.blurb}`, time);
}

function stageCover(world) {
  const s = world.state;
  s.screen = SCREEN_PLAY;
  world.ship.x = 1150;
  world.ship.y = 1050;
  world.ship.vx = 42;
  world.ship.vy = -12;
  world.ship.angle = -0.5;
  // Two staged rocks drifting near the ship, so the cover frame reads as a belt, not empty space.
  for (const [ax, ay, ar] of [[880, 1280, 18], [1420, 1320, 13]]) {
    world.asteroids.push({
      x: ax, y: ay, r: ar,
      vx: 6, vy: -4,
      rot: 0.7, rotSpeed: 0.12,
      verts: [1, 0.85, 1.1, 0.9, 1.05, 0.8, 1.12, 0.95, 0.88],
      hp: 1, maxHp: 1, kind: 'ti', fast: false,
    });
  }
  s.fuel = 82;
  s.resources = { he3: 12, ti: 8, ice: 5 };
  s.score = 240;
  note(world, 0, 'Keberangkatan', 'Arunika meninggalkan Stasiun Merak. Peta bintang terbuka.');
  scanAsFound(world, world.planets[0], 42); // Vireo
  world.camera.x = world.ship.x;
  world.camera.y = world.ship.y;
  world.camera.zoom = 1;
  world.camera.targetZoom = 1;
  world.logOpen = true;
}

function stageMining(world) {
  const s = world.state;
  s.screen = SCREEN_PLAY;
  world.ship.x = 3150;
  world.ship.y = 1850;
  world.ship.vx = 12;
  world.ship.vy = 6;
  world.ship.angle = 0.4;
  let target = null;
  let best = Infinity;
  for (const rock of world.asteroids) {
    const d = Math.hypot(rock.x - world.ship.x, rock.y - world.ship.y);
    if (d < best && d > 120) {
      best = d;
      target = rock;
    }
  }
  if (target) {
    target.hp = Math.min(target.hp, 1);
    world.miningBeam = {
      x1: world.ship.x + 20,
      y1: world.ship.y,
      x2: target.x,
      y2: target.y,
      until: 9999,
    };
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      world.pickups.push({
        x: target.x + Math.cos(a) * 46,
        y: target.y + Math.sin(a) * 46,
        vx: 0, vy: 0,
        kind: target.kind,
        value: 4,
        life: 999,
      });
    }
  }
  s.fuel = 64;
  s.resources = { he3: 24, ti: 18, ice: 11 };
  s.score = 690;
  note(world, 0, 'Keberangkatan', 'Arunika meninggalkan Stasiun Merak. Peta bintang terbuka.');
  dockAsFound(world, world.stations[1], 96); // Cakrawala
  scanAsFound(world, world.planets[1], 150); // Kestrel
  s.log.add('mining', 'Menambang sabuk', 'Laser menembus asteroid — Titanium dan Helium-3 terlepas.', 210);
  world.camera.x = world.ship.x;
  world.camera.y = world.ship.y;
  world.camera.zoom = 1;
  world.camera.targetZoom = 1;
  world.logOpen = true;
}

function stageLog(world) {
  const s = world.state;
  s.screen = SCREEN_PLAY;
  world.ship.x = 2200;
  world.ship.y = 2500;
  world.ship.vx = 18;
  world.ship.vy = -8;
  world.ship.angle = -0.35;
  s.fuel = 71;
  s.resources = { he3: 18, ti: 22, ice: 9 };
  s.score = 540;
  note(world, 0, 'Keberangkatan', 'Arunika meninggalkan Stasiun Merak. Peta bintang terbuka.');
  scanAsFound(world, world.planets[0], 42); // Vireo
  scanAsFound(world, world.planets[5], 130); // Sable
  dockAsFound(world, world.stations[0], 18); // Merak
  dockAsFound(world, world.stations[1], 205); // Cakrawala
  // Kestrel stays unscanned and in range, so the scan prompt shows.
  world.camera.x = world.ship.x;
  world.camera.y = world.ship.y;
  world.camera.zoom = 1;
  world.camera.targetZoom = 1;
  world.logOpen = true;
}

function stageVictory(world) {
  const s = world.state;
  s.screen = SCREEN_WIN;
  world.ship.x = 5050;
  world.ship.y = 2650;
  world.ship.angle = -0.8;
  s.fuel = 62;
  s.hull = 82;
  s.resources = { he3: 48, ti: 36, ice: 29 };
  s.artefacts = 3;
  note(world, 0, 'Keberangkatan', 'Arunika meninggalkan Stasiun Merak. Peta bintang terbuka.');
  scanAsFound(world, world.planets[0], 42); // Vireo
  scanAsFound(world, world.planets[1], 150); // Kestrel
  scanAsFound(world, world.planets[4], 260); // Pelagia
  for (const planet of [world.planets[2], world.planets[6], world.planets[7]]) {
    scanAsFound(world, planet, 300);
    planet.artefactTaken = true;
    s.log.add('artefact', `Artefak Kuno — ${planet.name}`, 'Sebuah artefak kuno terangkat dari permukaan. Ia berdenyut hangat.', 320);
  }
  s.winStats = {
    base: 2450,
    timeBonus: 1800,
    fuelBonus: 620,
    hullBonus: 410,
    total: 5280,
    time: 312,
    resources: { ...s.resources },
    discoveries: s.log.count,
  };
  s.score = s.winStats.total;
  world.camera.x = 3000;
  world.camera.y = 2000;
  world.camera.zoom = 0.17;
  world.camera.targetZoom = 0.17;
  world.logOpen = false;
}

/**
 * Put `world` into the named staged scene and return the screen to draw.
 * Names: '1' / 'cover', '2' / 'mining', '3' / 'log', '4' / 'victory'.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === '2' || name === 'mining') stageMining(world);
  else if (name === '3' || name === 'log') stageLog(world);
  else if (name === '4' || name === 'victory') stageVictory(world);
  else stageCover(world);
  return world.state.screen;
}
