// ARUNIKA: the world and its rules. One clear job: build the star map from a fixed seed and
// run the simulation — flight, fuel, mining, scanning, drones, artefacts, winning and losing.
// Rendering lives in render.js; this file only decides what happens.
import { SEED, WORLD, SHIP, PLANETS, STATIONS, BELT, STORM_COUNT, SCORE } from './config.js';
import { mulberry32, range, pick, int } from './random.js';
import { DiscoveryLog } from './log.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_WIN = 2;

const SCAN_RANGE_PLANET = 170;
const SCAN_RANGE_STATION = 210;
const DRONE_RANGE = 430;
const DRONE_FIRE_INTERVAL = 1.6;
const RESERVE_SECONDS = 10;

const NEBULAE = [
  { x: 900, y: 600, r: 900, color: '109, 40, 217' },
  { x: 4800, y: 700, r: 800, color: '29, 78, 216' },
  { x: 2500, y: 3300, r: 850, color: '234, 88, 12' },
  { x: 5200, y: 3300, r: 750, color: '126, 34, 206' },
  { x: 1200, y: 2600, r: 700, color: '14, 116, 144' },
];

function buildStars(rng, count, tileW, tileH) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rng() * tileW,
      y: rng() * tileH,
      size: range(rng, 0.6, 2.1),
      alpha: range(rng, 0.35, 1),
      tint: pick(rng, ['#ffffff', '#dbeafe', '#fef3c7', '#e0e7ff']),
    });
  }
  return stars;
}

function buildAsteroid(rng, x, y, r, fast) {
  const verts = [];
  const points = int(rng, 8, 11);
  for (let i = 0; i < points; i += 1) {
    verts.push(range(rng, 0.72, 1.12));
  }
  const angle = rng() * Math.PI * 2;
  const speed = fast ? range(rng, 70, 130) : range(rng, 4, 14);
  const dir = fast ? range(rng, -0.35, 0.35) + 0.25 : rng() * Math.PI * 2;
  return {
    x, y, r,
    vx: Math.cos(dir) * speed,
    vy: Math.sin(dir) * speed,
    rot: rng() * Math.PI * 2,
    rotSpeed: range(rng, -0.4, 0.4),
    verts,
    hp: r > 18 ? 2 : 1,
    maxHp: r > 18 ? 2 : 1,
    kind: pick(rng, ['he3', 'ti', 'ice']),
    fast,
  };
}

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    const rng = mulberry32(SEED);
    this.rng = rng;
    this.state = {
      screen: SCREEN_TITLE,
      time: 0,
      score: 0,
      fuel: SHIP.fuelMax,
      reserve: 0,
      hull: SHIP.hullMax,
      resources: { he3: 0, ti: 0, ice: 0 },
      artefacts: 0,
      log: new DiscoveryLog(),
      messages: [],
      paused: false,
      overReason: '',
      winStats: null,
    };
    this.ship = {
      x: STATIONS[0].x + 90,
      y: STATIONS[0].y + 40,
      vx: 0, vy: 0,
      angle: -Math.PI / 2,
      thrusting: false,
      invulnerableUntil: 0,
      fireCooldown: 0,
    };
    this.planets = PLANETS.map((def) => {
      const craters = [];
      const craterCount = int(rng, 5, 9);
      for (let i = 0; i < craterCount; i += 1) {
        const a = rng() * Math.PI * 2;
        const d = range(rng, 0.1, 0.72) * def.r;
        craters.push({ dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: range(rng, 0.06, 0.15) * def.r });
      }
      const bands = [];
      if (def.rings || def.id === 'iona') {
        for (let i = 0; i < 4; i += 1) bands.push({ y: range(rng, -0.6, 0.6), h: range(rng, 0.08, 0.16), shade: range(rng, 0.1, 0.3) });
      }
      return { ...def, craters, bands, scanned: false, artefactTaken: false };
    });
    this.stations = STATIONS.map((def) => ({ ...def, scanned: false }));
    this.asteroids = [];
    for (let i = 0; i < BELT.count; i += 1) {
      const a = rng() * Math.PI * 2;
      const f = range(rng, 0.8, 1.2);
      const x = BELT.cx + Math.cos(a) * BELT.rx * f;
      const y = BELT.cy + Math.sin(a) * BELT.ry * f;
      this.asteroids.push(buildAsteroid(rng, x, y, range(rng, 9, 26), false));
    }
    for (let i = 0; i < STORM_COUNT; i += 1) {
      const x = range(rng, BELT.cx - BELT.rx, BELT.cx + BELT.rx);
      const y = range(rng, BELT.cy - BELT.ry, BELT.cy + BELT.ry);
      this.asteroids.push(buildAsteroid(rng, x, y, range(rng, 12, 24), true));
    }
    this.drones = [];
    for (const planet of this.planets) {
      if (!planet.drones) continue;
      for (let i = 0; i < planet.drones; i += 1) {
        const drone = {
          planetId: planet.id,
          orbitAngle: (i / planet.drones) * Math.PI * 2,
          orbitRadius: planet.r + 95,
          orbitSpeed: range(rng, 0.25, 0.4),
          hp: 2,
          fireCooldown: range(rng, 0.5, 1.5),
          x: 0, y: 0,
        };
        // Place it on its orbit at once, so staged scenes render it correctly.
        drone.x = planet.x + Math.cos(drone.orbitAngle) * drone.orbitRadius;
        drone.y = planet.y + Math.sin(drone.orbitAngle) * drone.orbitRadius;
        this.drones.push(drone);
      }
    }
    this.bullets = [];
    this.pickups = [];
    this.miningBeam = null;
    this.logOpen = true;
    this.stars = [
      buildStars(rng, 130, 2400, 1600),
      buildStars(rng, 90, 2400, 1600),
      buildStars(rng, 55, 2400, 1600),
    ];
    this.nebulae = NEBULAE;
    this.camera = { x: this.ship.x, y: this.ship.y, zoom: 1, targetZoom: 1 };
  }

  /** The body the ship can scan or dock with right now, or null. */
  nearestScannable() {
    const { x, y } = this.ship;
    let best = null;
    let bestDist = Infinity;
    for (const planet of this.planets) {
      if (planet.scanned) continue;
      const d = Math.hypot(planet.x - x, planet.y - y) - planet.r;
      if (d < SCAN_RANGE_PLANET && d < bestDist) {
        bestDist = d;
        best = { kind: 'planet', body: planet };
      }
    }
    for (const station of this.stations) {
      if (station.scanned) continue;
      const d = Math.hypot(station.x - x, station.y - y) - station.r;
      if (d < SCAN_RANGE_STATION && d < bestDist) {
        bestDist = d;
        best = { kind: 'station', body: station };
      }
    }
    return best;
  }

  /** One line for the HUD: what the mission still asks of the pilot. */
  objectiveText() {
    if (this.state.artefacts >= 3) return 'Semua artefak ditemukan — kembali ke Merak!';
    return `Artefak kuno: ${this.state.artefacts}/3 — cari di dunia terjauh`;
  }

  addMessage(text, kind = 'info', seconds = 4) {
    this.state.messages.push({ text, kind, until: this.state.time + seconds });
    if (this.state.messages.length > 4) this.state.messages.shift();
  }

  startMission() {
    this.reset();
    this.state.screen = SCREEN_PLAY;
    this.state.log.add('note', 'Keberangkatan', 'Arunika meninggalkan Stasiun Merak. Peta bintang terbuka.', 0);
    this.addMessage('Misi dimulai — pindai dunia, tambang sabuk, kumpulkan 3 artefak.', 'info', 6);
  }

  /** Scan or dock with the body in range. Returns true when something was scanned. */
  scanNearest(sounds) {
    const found = this.nearestScannable();
    if (!found) return false;
    const s = this.state;
    if (found.kind === 'planet') {
      const planet = found.body;
      planet.scanned = true;
      s.score += SCORE.scan;
      s.resources[planet.resource] += 6;
      s.log.add('scan', planet.name, `${planet.kind} — ${planet.blurb}`, s.time);
      this.addMessage(`Dipindai: ${planet.name} — ${planet.kind}. +${SCORE.scan} poin.`, 'info');
      if (sounds) sounds.discovery();
      if (planet.artefact && !planet.artefactTaken) {
        planet.artefactTaken = true;
        s.artefacts += 1;
        s.score += SCORE.artefact;
        s.log.add('artefact', `Artefak Kuno — ${planet.name}`, 'Sebuah artefak kuno terangkat dari permukaan. Ia berdenyut hangat.', s.time);
        this.addMessage(`ARTEFAK KUNO ditemukan di ${planet.name}! (${s.artefacts}/3)`, 'artefact', 5);
        if (sounds) sounds.artefact();
        if (s.artefacts >= 3) this.completeMission();
      }
      return true;
    }
    const station = found.body;
    station.scanned = true;
    s.fuel = SHIP.fuelMax;
    s.reserve = 0;
    s.hull = Math.min(SHIP.hullMax, s.hull + 25);
    s.log.add('station', station.name, `${station.kind} — ${station.blurb} Bahan bakar penuh, lambung diperbaiki.`, s.time);
    this.addMessage(`${station.name}: bahan bakar penuh, lambung diperbaiki.`, 'info');
    if (sounds) sounds.dock();
    return true;
  }

  completeMission() {
    const s = this.state;
    const timeBonus = Math.max(0, 3000 - Math.floor(s.time) * 10);
    const fuelBonus = Math.floor(s.fuel) * SCORE.fuelBonusPerUnit;
    const hullBonus = Math.floor(s.hull) * SCORE.hullBonusPerUnit;
    s.winStats = {
      base: s.score,
      timeBonus,
      fuelBonus,
      hullBonus,
      total: s.score + timeBonus + fuelBonus + hullBonus,
      time: s.time,
      resources: { ...s.resources },
      discoveries: s.log.count,
    };
    s.score = s.winStats.total;
    s.screen = SCREEN_WIN;
    this.camera.targetZoom = 0.17;
    s.log.add('artefact', 'Ekspedisi selesai', 'Ketiga artefak kuno telah kembali ke tangan manusia.', s.time);
  }

  endMission(reason) {
    const s = this.state;
    s.overReason = reason;
    s.screen = SCREEN_OVER;
    if (reason === 'fuel') {
      s.log.add('note', 'Misi berakhir', 'Bahan bakar habis di tengah kehampaan. Arunika hanyut tanpa daya.', s.time);
    } else {
      s.log.add('note', 'Misi berakhir', 'Lambung Arunika hancur. Ekspedisi berhenti di sini.', s.time);
    }
  }

  breakAsteroid(asteroid, sounds) {
    const s = this.state;
    const drops = asteroid.r > 18 ? 3 : 2;
    for (let i = 0; i < drops; i += 1) {
      const a = this.rng() * Math.PI * 2;
      this.pickups.push({
        x: asteroid.x, y: asteroid.y,
        vx: Math.cos(a) * 40, vy: Math.sin(a) * 40,
        kind: asteroid.kind,
        value: 4,
        life: 14,
      });
    }
    if (sounds) sounds.explosion();
  }

  /** Advance the simulation one frame. `aim` is the mouse position in world coordinates. */
  step(dt, input, aim, sounds) {
    const s = this.state;
    if (s.screen !== SCREEN_PLAY || s.paused) return EVENT_NONE;
    s.time += dt;
    s.messages = s.messages.filter((m) => m.until > s.time);
    if (this.miningBeam && this.miningBeam.until < s.time) this.miningBeam = null;

    const ship = this.ship;
    const thrust = input.thrustVector();
    const hasFuel = s.fuel > 0;
    const onReserve = !hasFuel && s.reserve > 0;
    if (aim) ship.angle = Math.atan2(aim.y - ship.y, aim.x - ship.x);

    if (thrust && (hasFuel || onReserve)) {
      const power = hasFuel ? 1 : 0.4;
      ship.vx += thrust.x * SHIP.accel * power * dt;
      ship.vy += thrust.y * SHIP.accel * power * dt;
      ship.thrusting = true;
      if (hasFuel) {
        s.fuel = Math.max(0, s.fuel - SHIP.fuelDrainPerSecond * dt);
        if (s.fuel === 0) {
          s.reserve = RESERVE_SECONDS;
          this.addMessage('BAHAN BAKAR HABIS — cadangan darurat 10 detik! Cari stasiun!', 'warn', 5);
        }
      } else {
        s.reserve = Math.max(0, s.reserve - dt);
        if (s.reserve === 0) {
          if (sounds) sounds.stopThrust();
          this.endMission('fuel');
          return EVENT_OVER;
        }
      }
      if (sounds) sounds.startThrust();
    } else {
      ship.thrusting = false;
      if (sounds) sounds.stopThrust();
    }

    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    const damp = Math.exp(-SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }
    ship.fireCooldown = Math.max(0, ship.fireCooldown - dt);
    ship.invulnerableUntil = Math.max(0, ship.invulnerableUntil - dt);

    if (input.mouse.down && ship.fireCooldown === 0) {
      ship.fireCooldown = SHIP.fireInterval;
      const a = ship.angle;
      this.bullets.push({
        x: ship.x + Math.cos(a) * 22,
        y: ship.y + Math.sin(a) * 22,
        vx: Math.cos(a) * SHIP.bulletSpeed + ship.vx * 0.4,
        vy: Math.sin(a) * SHIP.bulletSpeed + ship.vy * 0.4,
        life: SHIP.bulletLife,
        friendly: true,
      });
      if (sounds) sounds.laser();
    }

    if (input.wasPressed('e')) this.scanNearest(sounds);

    // Bullets: fly, age, hit asteroids and drones.
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < 0 || b.x > WORLD.width || b.y < 0 || b.y > WORLD.height) {
        this.bullets.splice(i, 1);
        continue;
      }
      if (!b.friendly) {
        if (Math.hypot(b.x - ship.x, b.y - ship.y) < SHIP.radius + 5 && ship.invulnerableUntil === 0) {
          ship.hull -= 12;
          ship.invulnerableUntil = 1;
          this.bullets.splice(i, 1);
          if (sounds) sounds.hit();
          this.addMessage('Tembakan drone mengenai lambung! (-12)', 'warn', 3);
          if (ship.hull <= 0) {
            ship.hull = 0;
            this.endMission('hull');
            return EVENT_OVER;
          }
        }
        continue;
      }
      let consumed = false;
      for (let j = this.asteroids.length - 1; j >= 0; j -= 1) {
        const rock = this.asteroids[j];
        if (Math.hypot(b.x - rock.x, b.y - rock.y) < rock.r + 4) {
          rock.hp -= 1;
          if (rock.hp <= 0) {
            this.breakAsteroid(rock, sounds);
            this.asteroids.splice(j, 1);
          }
          consumed = true;
          break;
        }
      }
      if (!consumed) {
        for (let j = this.drones.length - 1; j >= 0; j -= 1) {
          const drone = this.drones[j];
          if (Math.hypot(b.x - drone.x, b.y - drone.y) < 16) {
            drone.hp -= 1;
            if (drone.hp <= 0) {
              s.score += SCORE.drone;
              this.addMessage(`Drone penjaga dihancurkan! +${SCORE.drone} poin.`, 'info');
              if (sounds) sounds.explosion();
              this.drones.splice(j, 1);
            }
            consumed = true;
            break;
          }
        }
      }
      if (consumed) this.bullets.splice(i, 1);
    }

    // Asteroids: drift, spin, wrap storm rocks back into the belt.
    for (const rock of this.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.rotSpeed * dt;
      if (rock.fast) {
        if (rock.x < BELT.cx - BELT.rx * 1.3) rock.x = BELT.cx + BELT.rx * 1.3;
        if (rock.x > BELT.cx + BELT.rx * 1.3) rock.x = BELT.cx - BELT.rx * 1.3;
        if (rock.y < BELT.cy - BELT.ry * 1.3) rock.y = BELT.cy + BELT.ry * 1.3;
        if (rock.y > BELT.cy + BELT.ry * 1.3) rock.y = BELT.cy - BELT.ry * 1.3;
      }
      if (Math.hypot(rock.x - ship.x, rock.y - ship.y) < rock.r + SHIP.radius - 2 && ship.invulnerableUntil === 0) {
        ship.hull -= 15;
        ship.invulnerableUntil = 1;
        const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
        ship.vx += Math.cos(push) * 260;
        ship.vy += Math.sin(push) * 260;
        if (sounds) sounds.hit();
        this.addMessage('Tabrakan asteroid! Lambung -15.', 'warn', 3);
        if (ship.hull <= 0) {
          ship.hull = 0;
          this.endMission('hull');
          return EVENT_OVER;
        }
      }
    }

    // Guard drones: orbit their planet and shoot at close ships.
    for (const drone of this.drones) {
      const planet = this.planets.find((p) => p.id === drone.planetId);
      drone.orbitAngle += drone.orbitSpeed * dt;
      drone.x = planet.x + Math.cos(drone.orbitAngle) * drone.orbitRadius;
      drone.y = planet.y + Math.sin(drone.orbitAngle) * drone.orbitRadius;
      drone.fireCooldown -= dt;
      const dist = Math.hypot(ship.x - drone.x, ship.y - drone.y);
      if (dist < DRONE_RANGE && drone.fireCooldown <= 0) {
        drone.fireCooldown = DRONE_FIRE_INTERVAL;
        const a = Math.atan2(ship.y - drone.y, ship.x - drone.x);
        this.bullets.push({
          x: drone.x, y: drone.y,
          vx: Math.cos(a) * 260,
          vy: Math.sin(a) * 260,
          life: 3,
          friendly: false,
        });
        if (sounds) sounds.laser();
      }
    }

    // Pickups: drift, magnetise toward the ship, get collected.
    for (let i = this.pickups.length - 1; i >= 0; i -= 1) {
      const p = this.pickups[i];
      p.life -= dt;
      const d = Math.hypot(ship.x - p.x, ship.y - p.y);
      if (d < SHIP.magnetRadius) {
        const a = Math.atan2(ship.y - p.y, ship.x - p.x);
        p.vx += Math.cos(a) * 320 * dt;
        p.vy += Math.sin(a) * 320 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (d < SHIP.pickupRadius) {
        s.resources[p.kind] += p.value;
        s.score += SCORE.pickup;
        if (sounds) sounds.pickup();
        this.pickups.splice(i, 1);
        continue;
      }
      if (p.life <= 0) this.pickups.splice(i, 1);
    }

    // Camera: follow the ship, ease toward the target zoom.
    const cam = this.camera;
    cam.x += (ship.x - cam.x) * Math.min(1, 5 * dt);
    cam.y += (ship.y - cam.y) * Math.min(1, 5 * dt);
    cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, 2 * dt);

    if (s.screen === SCREEN_WIN) return EVENT_WIN;
    return EVENT_NONE;
  }
}
