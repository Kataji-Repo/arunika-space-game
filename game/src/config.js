// ARUNIKA — Penjelajah Sabuk Asteroid: every number the game runs on.
// One clear job: constants only. The world, the ship and the bodies are defined here so the
// other files never hard-code a value twice.
export const SEED = 20261207;

export const WORLD = {
  width: 6000,
  height: 4000,
};

export const SHIP = {
  radius: 16,
  accel: 300,
  maxSpeed: 430,
  damping: 0.55, // velocity kept per second while coasting (exponential)
  turnRate: 9,
  fuelMax: 100,
  fuelDrainPerSecond: 5, // while thrusting
  hullMax: 100,
  bulletSpeed: 760,
  bulletLife: 1.1,
  fireInterval: 0.16,
  pickupRadius: 30,
  magnetRadius: 130,
};

export const RESOURCES = {
  he3: { name: 'Helium-3', short: 'He-3', color: '#22d3ee' },
  ti: { name: 'Titanium', short: 'Ti', color: '#cbd5e1' },
  ice: { name: 'Air Es', short: 'Es', color: '#7dd3fc' },
};

// Eight planets. `artefact: true` marks the three farthest worlds, where the ancient artefacts sleep.
export const PLANETS = [
  { id: 'vireo', name: 'Vireo', kind: 'Raksasa gas bercincin', x: 1500, y: 900, r: 150, base: '#0e7490', light: '#67e8f9', dark: '#164e63', resource: 'he3', rings: true, blurb: 'Cincin es Vireo memantulkan cahaya bintang — kaya Helium-3.' },
  { id: 'kestrel', name: 'Kestrel', kind: 'Dunia gurun karat', x: 2400, y: 2600, r: 110, base: '#b45309', light: '#fdba74', dark: '#7c2d12', resource: 'ti', rings: false, blurb: 'Bukit karat Kestrel menyimpan urat Titanium di bawah pasirnya.' },
  { id: 'nuala', name: 'Nuala', kind: 'Dunia es', x: 3300, y: 800, r: 95, base: '#0369a1', light: '#bae6fd', dark: '#0c4a6e', resource: 'ice', rings: false, artefact: true, blurb: 'Gletser Nuala membeku di atas laut Air Es — dan sesuatu yang tua di bawahnya.' },
  { id: 'ostram', name: 'Ostram', kind: 'Dunia vulkanik', x: 3800, y: 3000, r: 120, base: '#c2410c', light: '#fdba74', dark: '#431407', resource: 'ti', rings: false, drones: 3, blurb: 'Lava Ostram mengalir di retakan — drone penjaga mengorbit di atasnya.' },
  { id: 'pelagia', name: 'Pelagia', kind: 'Dunia samudra', x: 4600, y: 2400, r: 105, base: '#1d4ed8', light: '#93c5fd', dark: '#172554', resource: 'ice', rings: false, blurb: 'Satu samudra menutupi Pelagia; Air Es-nya murni dan dalam.' },
  { id: 'sable', name: 'Sable', kind: 'Dunia basal berkawah', x: 1800, y: 3300, r: 90, base: '#475569', light: '#cbd5e1', dark: '#0f172a', resource: 'ti', rings: false, blurb: 'Kawah Sable mencatat setiap tumbukan — dan setiap urat Titanium.' },
  { id: 'iona', name: 'Iona', kind: 'Dunia awan ungu', x: 4800, y: 1200, r: 130, base: '#7e22ce', light: '#d8b4fe', dark: '#3b0764', resource: 'he3', rings: false, artefact: true, blurb: 'Awan ungu Iona menyembunyikan Helium-3 — dan sebuah artefak kuno.' },
  { id: 'tethra', name: 'Tethra', kind: 'Dunia amber terjauh', x: 5300, y: 2900, r: 140, base: '#a16207', light: '#fde68a', dark: '#451a03', resource: 'he3', rings: false, drones: 3, artefact: true, blurb: 'Tethra, dunia terjauh: angin amber, drone penjaga, dan artefak terakhir.' },
];

export const STATIONS = [
  { id: 'merak', name: 'Stasiun Merak', kind: 'Stasiun rumah', x: 700, y: 2000, r: 46, blurb: 'Pangkalan awal ekspedisi. Isi bahan bakar dan perbaiki lambung di sini.' },
  { id: 'cakrawala', name: 'Stasiun Cakrawala', kind: 'Stasiun tengah', x: 3000, y: 1900, r: 46, blurb: 'Pos tengah di tepi sabuk asteroid. Bahan bakar dan perbaikan tersedia.' },
  { id: 'senja', name: 'Stasiun Senja', kind: 'Stasiun jauh', x: 5000, y: 2000, r: 46, blurb: 'Pos terdepan di ujung peta. Jangan lewatkan pengisian terakhir ini.' },
];

// The asteroid belt: an elliptical band the miners work.
export const BELT = { cx: 3300, cy: 1900, rx: 1050, ry: 620, count: 64 };
export const STORM_COUNT = 12; // fast drifting asteroids crossing the belt

export const SCORE = {
  scan: 100,
  artefact: 500,
  drone: 150,
  pickup: 25,
  fuelBonusPerUnit: 10,
  hullBonusPerUnit: 5,
};

export const VIEW = {
  width: 1280,
  height: 720,
  minimapWidth: 196,
  minimapHeight: 132,
  logWidth: 308,
};
