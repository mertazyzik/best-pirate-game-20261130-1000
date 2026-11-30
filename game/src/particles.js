// Particles and floating text: splashes, smoke, explosions, foam puffs and
// damage numbers. Pure cosmetics — nothing here changes the game state.

import { PAL } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
    this.texts = [];
  }

  splash(x, y, big = false) {
    const n = big ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 30 + Math.random() * (big ? 90 : 50);
      this.list.push({ kind: 'drop', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.5 + Math.random() * 0.3, max: 0.8, r: 2 + Math.random() * 2 });
    }
    this.list.push({ kind: 'ring', x, y, r: 4, life: 0.6, max: 0.6 });
  }

  smoke(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.list.push({ kind: 'smoke', x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 14, vy: -18 - Math.random() * 20, life: 0.9 + Math.random() * 0.5, max: 1.4, r: 6 + Math.random() * 8 });
    }
  }

  explosion(x, y) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 60 + Math.random() * 160;
      this.list.push({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, max: 0.9, r: 2 + Math.random() * 3 });
    }
    this.list.push({ kind: 'ring', x, y, r: 6, life: 0.7, max: 0.7 });
    this.smoke(x, y, 10);
  }

  foam(x, y) {
    this.list.push({ kind: 'foam', x, y, vx: 0, vy: 0, life: 0.7, max: 0.7, r: 4 + Math.random() * 4 });
  }

  damageNumber(x, y, text, color = '#ffd34d') {
    this.texts.push({ x, y, text, color, life: 1.1, max: 1.1 });
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      p.x += (p.vx || 0) * dt;
      p.y += (p.vy || 0) * dt;
      if (p.kind === 'ring') p.r += 90 * dt;
      if (p.kind === 'drop') p.vy += 220 * dt;
      if (p.kind === 'smoke') p.r += 12 * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const t of this.texts) { t.life -= dt; t.y -= 34 * dt; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'drop') {
        ctx.fillStyle = `rgba(207,238,242,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = `rgba(207,238,242,${a})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else if (p.kind === 'smoke') {
        ctx.fillStyle = `rgba(120,120,120,${a * 0.55})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'spark') {
        ctx.fillStyle = `rgba(255,${Math.floor(140 + 100 * a)},40,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * a + 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'foam') {
        ctx.fillStyle = `rgba(207,238,242,${a * 0.6})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (const t of this.texts) {
      const a = Math.max(0, t.life / t.max);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(16,24,32,0.9)'; ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
