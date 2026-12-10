// A fixed set of dots that re-form into any sampled shape at any position,
// travelling there with a staggered, slightly arced "comet" motion. Plain 2D
// canvas, no dependencies. Coordinates are whatever space the caller draws in.

const GLOW_RGB = [176, 120, 255];

// Magnet: only the dots within MAGNET_RADIUS of the pointer lean toward it, up to
// MAGNET_PULL of the distance, and eases back when the pointer leaves.
const MAGNET_RADIUS = 28;
const MAGNET_PULL = 0.85;
const MAGNET_EASE = 0.16;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * @typedef {object} SwarmTarget
 * @property {number} cx icon centre
 * @property {number} cy
 * @property {number} size icon box size
 * @property {Float32Array} points normalised points from sampleShape()
 * @property {number} dotRadius
 * @property {readonly number[]} color rgb
 * @property {number} glow 0-1 strength of the soft glow behind the icon
 * @property {readonly number[]} [glowColor] rgb of the glow, default violet
 *
 * @typedef {object} Transition
 * @property {number} duration ms each dot travels
 * @property {number} spread ms of stagger across dots
 * @property {"travel" | "sweep"} order travel = comet (leaders go first), sweep = left-to-right wipe
 * @property {number} [arc] max sideways bow of the path, as a fraction of distance
 * @property {boolean} [instant]
 */
export class ParticleSwarm {
  constructor(count) {
    this.count = count;
    const mk = () => new Float32Array(count);
    this.x = mk(); this.y = mk(); this.r = mk();
    this.px = mk(); this.py = mk(); // previous frame, for motion streaks
    this.fx = mk(); this.fy = mk(); this.fr = mk();
    this.tx = mk(); this.ty = mk(); this.tr = mk();
    this.delay = mk(); this.bow = mk();
    this.ox = mk(); this.oy = mk(); // magnet offset per dot
    this.start = 0;
    this.duration = 1;
    this.spread = 0;
    this.colorFrom = [255, 255, 255];
    this.colorTo = [255, 255, 255];
    this.color = [255, 255, 255];
    this.glowFrom = { x: 0, y: 0, a: 0, s: 0 };
    this.glowTo = { x: 0, y: 0, a: 0, s: 0 };
    this.glow = { x: 0, y: 0, a: 0, s: 0 };
    this.glowRgb = GLOW_RGB;
    this.glowRgbFrom = GLOW_RGB;
    this.glowRgbTo = GLOW_RGB;
    this.opacity = 1;
    this.opacityFrom = 1;
    this.opacityTo = 1;
  }

  /** Scatter the dots in a loose cloud (the entrance start state). */
  scatter(cx, cy, rx, ry, dotRadius) {
    for (let i = 0; i < this.count; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random());
      this.x[i] = this.px[i] = this.tx[i] = cx + Math.cos(a) * rx * d;
      this.y[i] = this.py[i] = this.ty[i] = cy + Math.sin(a) * ry * d;
      this.r[i] = this.tr[i] = dotRadius;
    }
    this.glow = { x: cx, y: cy, a: 0, s: 0 };
    this.glowTo = { ...this.glow };
    this.opacity = this.opacityTo = 0;
    this.start = -Infinity;
  }

  /** @param {SwarmTarget} t @param {Transition} opts */
  setTarget(t, now, opts) {
    // Freeze the current state as the new origin, so a move can be interrupted mid-flight.
    this.step(now);
    this.fx.set(this.x); this.fy.set(this.y); this.fr.set(this.r);
    this.colorFrom = this.color;
    this.colorTo = t.color;
    this.glowFrom = { ...this.glow };
    this.glowTo = { x: t.cx, y: t.cy, a: t.glow, s: t.size };
    this.glowRgbFrom = this.glowRgb;
    this.glowRgbTo = t.glowColor ?? GLOW_RGB;
    this.opacityFrom = this.opacity;
    this.opacityTo = 1;

    for (let i = 0; i < this.count; i++) {
      this.tx[i] = t.cx + t.points[i * 2] * t.size;
      this.ty[i] = t.cy + t.points[i * 2 + 1] * t.size;
      this.tr[i] = t.dotRadius;
    }

    if (opts.instant) {
      this.x.set(this.tx); this.y.set(this.ty); this.r.set(this.tr);
      this.px.set(this.tx); this.py.set(this.ty);
      this.color = t.color;
      this.glow = { ...this.glowTo };
      this.glowRgb = this.glowRgbTo;
      this.opacity = 1;
      this.start = -Infinity;
      return;
    }

    let mx = 0, my = 0;
    for (let i = 0; i < this.count; i++) { mx += this.fx[i]; my += this.fy[i]; }
    mx /= this.count; my /= this.count;
    let dx = t.cx - mx, dy = t.cy - my;
    const len = Math.hypot(dx, dy);
    const useSweep = opts.order === "sweep" || len < 8;
    if (useSweep) { dx = 1; dy = 0; } else { dx /= len; dy /= len; }

    let lo = Infinity, hi = -Infinity;
    const proj = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      proj[i] = (this.fx[i] - mx) * dx + (this.fy[i] - my) * dy;
      lo = Math.min(lo, proj[i]); hi = Math.max(hi, proj[i]);
    }
    const range = hi - lo || 1;
    const arc = opts.arc ?? 0.12;
    for (let i = 0; i < this.count; i++) {
      let rank = (proj[i] - lo) / range; // 0 trailing, 1 leading
      if (!useSweep) rank = 1 - rank; // leaders leave first
      this.delay[i] = clamp01(rank * 0.85 + Math.random() * 0.15) * opts.spread;
      this.bow[i] = (Math.random() * 2 - 1) * arc;
    }

    this.start = now;
    this.duration = opts.duration;
    this.spread = opts.spread;
  }

  /** Advance the dots. Returns true while anything is still moving. */
  step(now) {
    const elapsed = now - this.start;
    const total = this.duration + this.spread;
    if (!(elapsed < total)) {
      if (this.start !== -Infinity) {
        this.x.set(this.tx); this.y.set(this.ty); this.r.set(this.tr);
        this.color = this.colorTo;
        this.glow = { ...this.glowTo };
        this.glowRgb = this.glowRgbTo;
        this.opacity = this.opacityTo;
        this.start = -Infinity;
      }
      return false;
    }
    for (let i = 0; i < this.count; i++) {
      const e = easeInOutCubic(clamp01((elapsed - this.delay[i]) / this.duration));
      const ddx = this.tx[i] - this.fx[i];
      const ddy = this.ty[i] - this.fy[i];
      const b = Math.sin(Math.PI * e) * this.bow[i];
      // The bow is perpendicular to the path and scales with the distance.
      this.x[i] = this.fx[i] + ddx * e - ddy * b;
      this.y[i] = this.fy[i] + ddy * e + ddx * b;
      this.r[i] = lerp(this.fr[i], this.tr[i], e);
    }
    const g = easeInOutCubic(clamp01(elapsed / total));
    this.color = [
      lerp(this.colorFrom[0], this.colorTo[0], g),
      lerp(this.colorFrom[1], this.colorTo[1], g),
      lerp(this.colorFrom[2], this.colorTo[2], g),
    ];
    this.glow = {
      x: lerp(this.glowFrom.x, this.glowTo.x, g),
      y: lerp(this.glowFrom.y, this.glowTo.y, g),
      a: lerp(this.glowFrom.a, this.glowTo.a, g),
      s: lerp(this.glowFrom.s, this.glowTo.s, g),
    };
    this.glowRgb = [
      lerp(this.glowRgbFrom[0], this.glowRgbTo[0], g),
      lerp(this.glowRgbFrom[1], this.glowRgbTo[1], g),
      lerp(this.glowRgbFrom[2], this.glowRgbTo[2], g),
    ];
    this.opacity = lerp(this.opacityFrom, this.opacityTo, clamp01(elapsed / (this.duration * 0.6)));
    return true;
  }

  /**
   * Ease each dot toward (or back from) the pointer. Returns true while any
   * dot is still shifting, so the caller keeps painting.
   * @param {{ x: number, y: number } | null} pointer in the same space as the dots; null = none
   */
  magnet(pointer) {
    let busy = false;
    for (let i = 0; i < this.count; i++) {
      let wx = 0, wy = 0;
      if (pointer) {
        const dx = pointer.x - this.x[i];
        const dy = pointer.y - this.y[i];
        const d = Math.hypot(dx, dy);
        if (d < MAGNET_RADIUS) {
          const f = (1 - d / MAGNET_RADIUS) ** 2 * MAGNET_PULL;
          wx = dx * f;
          wy = dy * f;
        }
      }
      const mx = (wx - this.ox[i]) * MAGNET_EASE;
      const my = (wy - this.oy[i]) * MAGNET_EASE;
      this.ox[i] += mx;
      this.oy[i] += my;
      if (Math.abs(mx) > 0.01 || Math.abs(my) > 0.01 || Math.abs(this.ox[i]) > 0.02 || Math.abs(this.oy[i]) > 0.02) busy = true;
    }
    return busy;
  }

  draw(ctx) {
    const { glow, color } = this;
    if (glow.a > 0.01 && glow.s > 0) {
      const rad = glow.s * 2.4;
      const g = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, rad);
      const [r, gg, b] = this.glowRgb.map((v) => v | 0);
      g.addColorStop(0, `rgba(${r},${gg},${b},${0.2 * glow.a})`);
      g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(glow.x - rad, glow.y - rad, rad * 2, rad * 2);
    }

    const rgb = `rgb(${color[0] | 0},${color[1] | 0},${color[2] | 0})`;
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = rgb;
    ctx.strokeStyle = rgb;
    ctx.lineCap = "round";
    for (let i = 0; i < this.count; i++) {
      const bx = this.x[i], by = this.y[i], r = this.r[i];
      const x = bx + this.ox[i], y = by + this.oy[i];
      const vx = bx - this.px[i], vy = by - this.py[i];
      const speed = Math.hypot(vx, vy);
      if (speed > r * 1.5) {
        // A short motion streak while in flight.
        const k = Math.min(1, 3.5 / speed);
        ctx.lineWidth = r * 2;
        ctx.beginPath();
        ctx.moveTo(x - vx * k, y - vy * k);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.px[i] = bx;
      this.py[i] = by;
    }
    ctx.globalAlpha = 1;
  }
}
