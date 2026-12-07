// ARUNIKA: everything the eye sees. One clear job: draw the world, the ship and the HUD on
// the canvas. It never changes game state — it only reads the world and paints it.
import { WORLD, SHIP, RESOURCES, VIEW } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { DiscoveryLog } from './log.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const PARALLAX = [0.2, 0.45, 0.7];
const TILE_W = 2400;
const TILE_H = 1600;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  worldToScreen(x, y, camera) {
    return {
      x: (x - camera.x) * camera.zoom + this.width / 2,
      y: (y - camera.y) * camera.zoom + this.height / 2,
    };
  }

  screenToWorld(x, y, camera) {
    return {
      x: (x - this.width / 2) / camera.zoom + camera.x,
      y: (y - this.height / 2) / camera.zoom + camera.y,
    };
  }

  /** The whole frame: world in world-space, HUD and overlays in screen-space. */
  draw(world, input, time) {
    const ctx = this.ctx;
    const state = world.state;
    const camera = world.camera;
    ctx.clearRect(0, 0, this.width, this.height);

    const bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, '#04060f');
    bg.addColorStop(0.55, '#0a1030');
    bg.addColorStop(1, '#12081f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    this.drawStarfield(world, camera);
    ctx.save();
    ctx.translate(this.width / 2, this.height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    this.drawNebulae(world);
    for (const planet of world.planets) this.drawPlanet(ctx, planet, time);
    for (const station of world.stations) this.drawStation(ctx, station, time);
    for (const rock of world.asteroids) this.drawAsteroid(ctx, rock);
    for (const pickup of world.pickups) this.drawPickup(ctx, pickup, time);
    for (const drone of world.drones) this.drawDrone(ctx, drone, time);
    for (const bullet of world.bullets) this.drawBullet(ctx, bullet);
    if (world.miningBeam) this.drawMiningBeam(ctx, world.miningBeam);
    if (state.screen !== SCREEN_TITLE) this.drawShip(ctx, world, time);
    ctx.restore();

    if (state.screen === SCREEN_PLAY || state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) {
      this.drawHud(world, time);
    }
    if (state.screen === SCREEN_TITLE) this.drawTitle(world, time);
    else if (state.screen === SCREEN_OVER) this.drawGameOver(world);
    else if (state.screen === SCREEN_WIN) this.drawVictory(world);
  }

  drawStarfield(world, camera) {
    const ctx = this.ctx;
    for (let layer = 0; layer < world.stars.length; layer += 1) {
      const factor = PARALLAX[layer];
      for (const star of world.stars[layer]) {
        const sx = (((star.x - camera.x * factor) % TILE_W) + TILE_W) % TILE_W;
        const sy = (((star.y - camera.y * factor) % TILE_H) + TILE_H) % TILE_H;
        if (sx > this.width + 4 || sy > this.height + 4) continue;
        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = star.tint;
        ctx.fillRect(sx, sy, star.size, star.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawNebulae(world) {
    const ctx = this.ctx;
    for (const nebula of world.nebulae) {
      const g = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      g.addColorStop(0, `rgba(${nebula.color}, 0.20)`);
      g.addColorStop(0.6, `rgba(${nebula.color}, 0.08)`);
      g.addColorStop(1, `rgba(${nebula.color}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(nebula.x, nebula.y, nebula.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlanet(ctx, planet, time) {
    const { x, y, r } = planet;
    const halo = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.7);
    halo.addColorStop(0, `${planet.light}30`);
    halo.addColorStop(1, `${planet.light}00`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    const sphere = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    sphere.addColorStop(0, planet.light);
    sphere.addColorStop(0.45, planet.base);
    sphere.addColorStop(1, planet.dark);
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    for (const band of planet.bands) {
      ctx.fillStyle = `rgba(255,255,255,${band.shade})`;
      ctx.fillRect(x - r, y + band.y * r - (band.h * r) / 2, r * 2, band.h * r);
    }
    for (const crater of planet.craters) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(x + crater.dx, y + crater.dy, crater.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (planet.rings) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.55)';
      ctx.lineWidth = r * 0.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.3)';
      ctx.lineWidth = r * 0.05;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.45, r * 0.33, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (planet.artefact && !planet.artefactTaken) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 3);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = '#fbbf24';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 14;
      const my = y - r - 26;
      ctx.beginPath();
      ctx.moveTo(x, my - 9);
      ctx.lineTo(x + 8, my);
      ctx.lineTo(x, my + 9);
      ctx.lineTo(x - 8, my);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('ARTEFAK', x, y - r - 40);
    }

    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(planet.name, x, y - r - 12);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(planet.kind, x, y + r + 18);
  }

  drawStation(ctx, station, time) {
    const { x, y, r } = station;
    ctx.save();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const arm = time * 0.5;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(arm) * r, y + Math.sin(arm) * r);
    ctx.lineTo(x - Math.cos(arm) * r, y - Math.sin(arm) * r);
    ctx.moveTo(x + Math.cos(arm + Math.PI / 2) * r, y + Math.sin(arm + Math.PI / 2) * r);
    ctx.lineTo(x - Math.cos(arm + Math.PI / 2) * r, y - Math.sin(arm + Math.PI / 2) * r);
    ctx.stroke();
    const hub = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, r * 0.8);
    hub.addColorStop(0, '#f1f5f9');
    hub.addColorStop(0.6, '#94a3b8');
    hub.addColorStop(1, '#334155');
    ctx.fillStyle = hub;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.5 + 0.5 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.4 + blink * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(station.name, x, y - r - 26);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('Stasiun — isi bahan bakar [E]', x, y + r + 32);
  }

  drawAsteroid(ctx, rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    for (let i = 0; i < rock.verts.length; i += 1) {
      const a = (i / rock.verts.length) * Math.PI * 2;
      const rr = rock.r * rock.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = rock.fast ? '#57534e' : '#78716c';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (rock.hp < rock.maxHp) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-rock.r * 0.4, -rock.r * 0.3);
      ctx.lineTo(rock.r * 0.3, rock.r * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPickup(ctx, pickup, time) {
    const color = RESOURCES[pickup.kind].color;
    const bob = Math.sin(time * 5 + pickup.x) * 1.5;
    ctx.save();
    ctx.translate(pickup.x, pickup.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  drawDrone(ctx, drone, time) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 6 + drone.orbitAngle * 3);
    ctx.save();
    ctx.translate(drone.x, drone.y);
    ctx.rotate(Math.atan2(Math.sin(drone.orbitAngle), Math.cos(drone.orbitAngle)) + Math.PI / 2);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(254, 202, 202, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBullet(ctx, bullet) {
    if (bullet.friendly) {
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bullet.x - bullet.vx * 0.02, bullet.y - bullet.vy * 0.02);
      ctx.lineTo(bullet.x, bullet.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f97316';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  drawMiningBeam(ctx, beam) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(beam.x1, beam.y1);
    ctx.lineTo(beam.x2, beam.y2);
    ctx.stroke();
    ctx.restore();
  }

  drawShip(ctx, world, time) {
    const ship = world.ship;
    if (ship.invulnerableUntil > 0 && Math.floor(time * 10) % 2 === 0) return; // hit blink
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flicker = 12 + Math.sin(time * 42) * 4 + Math.sin(time * 61) * 3;
      const flame = ctx.createLinearGradient(-12, 0, -12 - flicker - 10, 0);
      flame.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
      flame.addColorStop(0.5, 'rgba(249, 115, 22, 0.8)');
      flame.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-10, 5);
      ctx.lineTo(-12 - flicker, 0);
      ctx.lineTo(-10, -5);
      ctx.closePath();
      ctx.fill();
    }
    const body = ctx.createLinearGradient(-14, -10, 18, 0);
    body.addColorStop(0, '#cbd5e1');
    body.addColorStop(0.6, '#e2e8f0');
    body.addColorStop(1, '#f8fafc');
    ctx.fillStyle = body;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0891b2';
    ctx.beginPath();
    ctx.arc(6, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** Rounded rectangle helper. */
  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  bar(ctx, x, y, w, h, fraction, fill, empty = 'rgba(255,255,255,0.14)') {
    ctx.fillStyle = empty;
    this.roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    if (fraction > 0) {
      ctx.fillStyle = fill;
      this.roundRect(ctx, x, y, Math.max(h, w * Math.min(1, fraction)), h, h / 2);
      ctx.fill();
    }
  }

  drawHud(world, time) {
    const ctx = this.ctx;
    const s = world.state;
    const pad = 12;
    const panelW = 236;

    // Top-left: resources, fuel, hull, score. Rows are spaced so nothing overlaps:
    // title 34, fuel label 56 / bar 62-71, hull label 90 / bar 96-105,
    // resources 130 / 148 / 166, artefacts 186. Panel height 200.
    ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
    this.roundRect(ctx, pad, pad, panelW, 200, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('ARUNIKA', pad + 12, pad + 22);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Skor ${s.score.toLocaleString('id-ID')}`, pad + 128, pad + 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 12px ${FONT}`;
    ctx.fillText('Bahan bakar', pad + 12, pad + 44);
    const fuelFraction = s.fuel / 100;
    const fuelColor = s.reserve > 0 ? '#f59e0b' : fuelFraction < 0.25 ? '#ef4444' : '#22c55e';
    this.bar(ctx, pad + 12, pad + 50, panelW - 24, 9, fuelFraction, fuelColor);
    if (s.reserve > 0) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`CADANGAN ${Math.ceil(s.reserve)} dtk`, pad + 12, pad + 78);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('Lambung', pad + panelW - 12, pad + 78);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText('Lambung', pad + 12, pad + 78);
    }
    this.bar(ctx, pad + 12, pad + 84, panelW - 24, 9, s.hull / 100, '#38bdf8');
    let ry = pad + 118;
    for (const key of ['he3', 'ti', 'ice']) {
      const res = RESOURCES[key];
      ctx.fillStyle = res.color;
      ctx.save();
      ctx.translate(pad + 16, ry - 3);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(`${res.short}  ${s.resources[key]}`, pad + 28, ry);
      ry += 18;
    }
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText(`◆ Artefak  ${s.artefacts}/3`, pad + 12, pad + 174);

    // Top-center: objective.
    ctx.font = `600 13px ${FONT}`;
    const objective = world.objectiveText();
    const ow = ctx.measureText(objective).width + 28;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
    this.roundRect(ctx, (this.width - ow) / 2, pad, ow, 30, 15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.fillText(objective, this.width / 2, pad + 20);

    // Top-right: mission clock.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(`⏱ ${DiscoveryLog.clock(s.time)}`, this.width - pad - 12, pad + 20);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('L: Log  ·  P: Jeda  ·  M: Suara', this.width - pad - 12, pad + 38);

    // Toasts under the objective.
    ctx.textAlign = 'center';
    let ty = pad + 52;
    for (const message of s.messages) {
      const color = message.kind === 'artefact' ? '#fbbf24' : message.kind === 'warn' ? '#fca5a5' : '#e2e8f0';
      ctx.font = `600 13px ${FONT}`;
      const mw = ctx.measureText(message.text).width + 24;
      ctx.fillStyle = 'rgba(4, 8, 20, 0.66)';
      this.roundRect(ctx, (this.width - mw) / 2, ty, mw, 26, 13);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(message.text, this.width / 2, ty + 18);
      ty += 32;
    }

    // Scan / dock prompt, bottom-center.
    const near = world.nearestScannable();
    if (near && s.screen === SCREEN_PLAY) {
      const label = near.kind === 'planet'
        ? `[E] Pindai ${near.body.name} — ${near.body.kind}`
        : `[E] Berlabuh di ${near.body.name} — isi bahan bakar`;
      ctx.font = `700 14px ${FONT}`;
      const pw = ctx.measureText(label).width + 30;
      const py = this.height - 52;
      ctx.fillStyle = 'rgba(8, 145, 178, 0.85)';
      this.roundRect(ctx, (this.width - pw) / 2, py, pw, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(label, this.width / 2, py + 21);
    }

    // Bottom-left: controls hint.
    ctx.textAlign = 'left';
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
    ctx.fillText('WASD terbang  ·  Mouse arah + klik tembak  ·  E pindai  ·  R mulai ulang', pad + 2, this.height - 14);

    this.drawLogPanel(world);
    this.drawMinimap(world);
  }

  drawLogPanel(world) {
    if (!world.logOpen) return;
    const ctx = this.ctx;
    const s = world.state;
    const w = VIEW.logWidth;
    const x = this.width - w - 12;
    const y = 64;
    const h = Math.min(320, this.height - y - VIEW.minimapHeight - 36);
    ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
    this.roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`LOG PENEMUAN  (${s.log.count})`, x + 12, y + 22);
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('L menutup', x + w - 62, y + 22);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 30);
    ctx.lineTo(x + w - 12, y + 30);
    ctx.stroke();
    const entries = s.log.entries.slice(-6);
    let ey = y + 52;
    const kindColor = { scan: '#22d3ee', artefact: '#fbbf24', station: '#4ade80', mining: '#fbbf24', note: '#94a3b8' };
    for (const entry of entries) {
      ctx.fillStyle = kindColor[entry.kind] || '#94a3b8';
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(`${DiscoveryLog.clock(entry.time)}  ${entry.title}`, x + 12, ey);
      ey += 16;
      ctx.fillStyle = '#cbd5e1';
      ctx.font = `11px ${FONT}`;
      const words = entry.detail.split(' ');
      let line = '';
      let lines = 0;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > w - 24 && line) {
          ctx.fillText(line, x + 12, ey);
          ey += 14;
          lines += 1;
          line = word;
          if (lines >= 2) break;
        } else {
          line = test;
        }
      }
      if (line && lines < 3) {
        ctx.fillText(line, x + 12, ey);
        ey += 14;
      }
      ey += 8;
      if (ey > y + h - 12) break;
    }
  }

  drawMinimap(world) {
    const ctx = this.ctx;
    const w = VIEW.minimapWidth;
    const h = VIEW.minimapHeight;
    const x = this.width - w - 12;
    const y = this.height - h - 12;
    const sx = w / WORLD.width;
    const sy = h / WORLD.height;
    ctx.fillStyle = 'rgba(4, 8, 20, 0.78)';
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    const dot = (wx, wy, color, size = 3) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + wx * sx, y + wy * sy, size, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const planet of world.planets) {
      dot(planet.x, planet.y, planet.base, 3.5);
      if (planet.artefact && !planet.artefactTaken) {
        ctx.fillStyle = '#fbbf24';
        const px = x + planet.x * sx;
        const py = y + planet.y * sy;
        ctx.beginPath();
        ctx.moveTo(px, py - 5);
        ctx.lineTo(px + 4, py);
        ctx.lineTo(px, py + 5);
        ctx.lineTo(px - 4, py);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (const station of world.stations) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(x + station.x * sx - 3, y + station.y * sy - 3, 6, 6);
    }
    for (const drone of world.drones) dot(drone.x, drone.y, '#ef4444', 2);
    const ship = world.ship;
    const shipX = x + ship.x * sx;
    const shipY = y + ship.y * sy;
    ctx.save();
    ctx.translate(shipX, shipY);
    ctx.rotate(ship.angle);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-4, 4);
    ctx.lineTo(-4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    const cam = world.camera;
    const vw = (this.width / cam.zoom) * sx;
    const vh = (this.height / cam.zoom) * sy;
    ctx.strokeRect(
      x + (cam.x - this.width / cam.zoom / 2) * sx,
      y + (cam.y - this.height / cam.zoom / 2) * sy,
      vw, vh,
    );
    ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
    ctx.font = `600 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('PETA', x + 6, y + 12);
  }

  drawTitle(world, time) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(4, 6, 15, 0.45)';
    ctx.fillRect(0, 0, this.width, this.height);
    const cx = this.width / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 ${Math.min(72, this.width / 14)}px ${FONT}`;
    ctx.fillText('ARUNIKA', cx, this.height * 0.3);
    ctx.fillStyle = '#67e8f9';
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('— PENJELAJAH SABUK ASTEROID —', cx, this.height * 0.3 + 36);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Pindai delapan planet dan tiga stasiun, tambang sabuk asteroid,', cx, this.height * 0.3 + 78);
    ctx.fillText('dan pulihkan tiga artefak kuno dari dunia terjauh.', cx, this.height * 0.3 + 100);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `13px ${FONT}`;
    ctx.fillText('WASD / panah — terbang      Mouse — arah, klik untuk menembak', cx, this.height * 0.3 + 140);
    ctx.fillText('E — pindai / berlabuh      L — log penemuan      P — jeda      M — suara', cx, this.height * 0.3 + 162);
    const pulse = 0.55 + 0.45 * Math.sin(time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('KLIK ATAU TEKAN ENTER UNTUK MEMULAI', cx, this.height * 0.3 + 214);
    ctx.globalAlpha = 1;
  }

  drawGameOver(world) {
    const ctx = this.ctx;
    const s = world.state;
    ctx.fillStyle = 'rgba(4, 6, 15, 0.72)';
    ctx.fillRect(0, 0, this.width, this.height);
    const cx = this.width / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fca5a5';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillText('MISI BERAKHIR', cx, this.height * 0.34);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `16px ${FONT}`;
    const reason = s.overReason === 'fuel'
      ? 'Bahan bakar habis — Arunika hanyut tanpa daya di kehampaan.'
      : 'Lambung Arunika hancur — ekspedisi berhenti di sini.';
    ctx.fillText(reason, cx, this.height * 0.34 + 36);
    this.drawStats(ctx, world, this.height * 0.34 + 84);
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('Tekan R untuk mencoba lagi', cx, this.height * 0.34 + 218);
  }

  drawVictory(world) {
    const ctx = this.ctx;
    const s = world.state;
    ctx.fillStyle = 'rgba(4, 6, 15, 0.55)';
    ctx.fillRect(0, 0, this.width, this.height);
    const cx = this.width / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 46px ${FONT}`;
    ctx.fillText('EKSPEDISI SELESAI', cx, this.height * 0.3);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Ketiga artefak kuno telah kembali ke tangan manusia.', cx, this.height * 0.3 + 34);
    this.drawStats(ctx, world, this.height * 0.3 + 78);
    ctx.fillStyle = '#fbbf24';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('Tekan R untuk ekspedisi baru', cx, this.height * 0.3 + 252);
  }

  drawStats(ctx, world, topY) {
    const s = world.state;
    const cx = this.width / 2;
    ctx.textAlign = 'center';
    const rows = s.winStats
      ? [
          ['Skor misi', s.winStats.base],
          ['Bonus waktu', s.winStats.timeBonus],
          ['Bonus bahan bakar', s.winStats.fuelBonus],
          ['Bonus lambung', s.winStats.hullBonus],
          ['SKOR AKHIR', s.winStats.total],
        ]
      : [
          ['Skor', s.score],
          ['Artefak', `${s.artefacts}/3`],
          ['Penemuan', s.log.count],
          ['Waktu misi', DiscoveryLog.clock(s.time)],
        ];
    let y = topY;
    for (const [label, value] of rows) {
      const last = label === 'SKOR AKHIR';
      ctx.font = last ? `800 18px ${FONT}` : `15px ${FONT}`;
      ctx.fillStyle = last ? '#fbbf24' : '#cbd5e1';
      ctx.fillText(`${label}   ${value}`, cx, y);
      y += last ? 30 : 26;
    }
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(
      `He-3 ${s.resources.he3}  ·  Titanium ${s.resources.ti}  ·  Air Es ${s.resources.ice}  ·  Penemuan ${s.log.count}`,
      cx, y + 6,
    );
  }
}
