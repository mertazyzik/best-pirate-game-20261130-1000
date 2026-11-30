// The charted sea: water, swell, lat/long grid, compass rose, islands,
// reefs, the dashed trade route and the treasure "X" marks. Pure drawing;
// the game logic lives in game.js.

import { CHART, ISLANDS, PAL, REEFS, SEA } from './config.js';

export class Sea {
  constructor() {
    this.time = 0;
    // Fixed swell crests so the sea looks the same from any screenshot angle.
    this.crestSeeds = [];
    for (let i = 0; i < 46; i++) {
      this.crestSeeds.push({
        x: (i * 173.3) % SEA.w, y: (i * 97.7) % SEA.h,
        len: 26 + (i % 5) * 9, phase: (i % 7) * 0.9, speed: 0.25 + (i % 3) * 0.12,
      });
    }
  }

  update(dt) { this.time += dt; }

  draw(ctx) {
    // Water: vertical gradient, deep at the top of the chart.
    const g = ctx.createLinearGradient(0, 0, 0, SEA.h);
    g.addColorStop(0, PAL.seaDeep);
    g.addColorStop(0.55, PAL.seaMid);
    g.addColorStop(1, PAL.seaLight);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SEA.w, SEA.h);

    this._drawGrid(ctx);
    this._drawRoute(ctx);
    this._drawSwell(ctx);
    this._drawCompassRose(ctx, 116, 596);
    this._drawIslands(ctx);
    this._drawReefs(ctx);
    this._drawTreasureMarks(ctx);
    this._drawEdgeLabels(ctx);
  }

  _drawGrid(ctx) {
    ctx.strokeStyle = PAL.chartLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = CHART.gridStep; x < SEA.w; x += CHART.gridStep) {
      ctx.moveTo(x, 0); ctx.lineTo(x, SEA.h);
    }
    for (let y = CHART.gridStep; y < SEA.h; y += CHART.gridStep) {
      ctx.moveTo(0, y); ctx.lineTo(SEA.w, y);
    }
    ctx.stroke();
    // Lat/long ticks with degrees, like a real chart.
    ctx.fillStyle = 'rgba(220,235,220,0.35)';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    for (let x = CHART.gridStep; x < SEA.w; x += CHART.gridStep) {
      ctx.fillText(`${Math.round(x / 16)}°W`, x + 4, 4);
    }
    for (let y = CHART.gridStep; y < SEA.h; y += CHART.gridStep) {
      ctx.fillText(`${Math.round(y / 16)}°N`, 4, y + 4);
    }
  }

  _drawRoute(ctx) {
    const pts = CHART.route;
    ctx.save();
    ctx.strokeStyle = 'rgba(242,183,5,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PAL.gold;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRADE ROUTE — Port Royal to Tortuga', 560, 668);
    ctx.restore();
  }

  _drawSwell(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(207,238,242,0.28)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const c of this.crestSeeds) {
      const bob = Math.sin(this.time * c.speed + c.phase) * 6;
      const alpha = 0.16 + 0.12 * Math.sin(this.time * c.speed + c.phase);
      ctx.globalAlpha = Math.max(0.05, alpha);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + bob);
      ctx.quadraticCurveTo(c.x + c.len / 2, c.y + bob - 5, c.x + c.len, c.y + bob);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCompassRose(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(232,217,168,0.92)';
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
    // 8-point star: long N/S/E/W, short diagonals.
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const len = i % 2 === 0 ? 42 : 26;
      ctx.fillStyle = i === 0 ? PAL.danger : PAL.ink;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.09) * len * 0.55, Math.sin(a - 0.09) * len * 0.55);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + 0.09) * len * 0.55, Math.sin(a + 0.09) * len * 0.55);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -56);
    ctx.font = '11px Georgia, serif';
    ctx.fillText('E', 56, 0); ctx.fillText('S', 0, 56); ctx.fillText('W', -56, 0);
    ctx.restore();
  }

  _drawIslands(ctx) {
    for (const isl of ISLANDS) {
      // Sand ring, then green interior, palms, and the chart name.
      ctx.fillStyle = '#d9c48f';
      ctx.beginPath(); ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4d7a3a';
      ctx.beginPath(); ctx.arc(isl.x, isl.y, isl.r * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d8f45';
      ctx.beginPath(); ctx.arc(isl.x - isl.r * 0.25, isl.y - isl.r * 0.2, isl.r * 0.42, 0, Math.PI * 2); ctx.fill();
      // Palms: trunk + 5 fronds.
      for (const [px, py, s] of [
        [isl.x - 10, isl.y - 6, 1], [isl.x + 16, isl.y + 10, 0.8], [isl.x + 2, isl.y - 22, 0.7],
      ]) {
        ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3 * s;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 3 * s, py - 14 * s); ctx.stroke();
        ctx.strokeStyle = '#2f6b2f'; ctx.lineWidth = 2 * s;
        for (let f = 0; f < 5; f++) {
          const a = -Math.PI / 2 + (f - 2) * 0.55;
          ctx.beginPath();
          ctx.moveTo(px + 3 * s, py - 14 * s);
          ctx.quadraticCurveTo(
            px + 3 * s + Math.cos(a) * 12 * s, py - 14 * s + Math.sin(a) * 12 * s,
            px + 3 * s + Math.cos(a) * 16 * s, py - 14 * s + Math.sin(a) * 16 * s + 6 * s,
          );
          ctx.stroke();
        }
      }
      ctx.fillStyle = PAL.chartInk;
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(isl.name, isl.x, isl.y + isl.r + 4);
    }
  }

  _drawReefs(ctx) {
    for (const reef of REEFS) {
      ctx.save();
      ctx.strokeStyle = 'rgba(240,120,90,0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.arc(reef.x, reef.y, reef.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(240,120,90,0.55)';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(reef.x + Math.cos(a) * reef.r * 0.55, reef.y + Math.sin(a) * reef.r * 0.55, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,200,180,0.9)';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('REEF', reef.x, reef.y - reef.r - 12);
      ctx.restore();
    }
  }

  _drawTreasureMarks(ctx) {
    ctx.save();
    ctx.strokeStyle = PAL.danger;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const [x, y] of [[470, 120], [940, 330], [180, 420]]) {
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9);
      ctx.moveTo(x + 9, y - 9); ctx.lineTo(x - 9, y + 9);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,220,0.85)';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('X marks the spot', 940, 356);
    ctx.restore();
  }

  _drawEdgeLabels(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(220,235,220,0.4)';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('— THE SPANISH MAIN — charted waters, beware the reefs —', 640, 24);
    ctx.restore();
  }
}
