// ARUNIKA: the discovery journal. One clear job: remember everything the ship has found, in
// mission-time order, so the log panel and the final report can read it back.
export class DiscoveryLog {
  constructor() {
    this.entries = [];
  }

  /** Record a discovery. `kind` is 'scan' | 'artefact' | 'station' | 'mining' | 'note'. */
  add(kind, title, detail, missionTime) {
    this.entries.push({ kind, title, detail, time: missionTime });
    return this.entries[this.entries.length - 1];
  }

  get count() {
    return this.entries.length;
  }

  get artefacts() {
    return this.entries.filter((entry) => entry.kind === 'artefact');
  }

  /** Mission clock as MM:SS. */
  static clock(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}
