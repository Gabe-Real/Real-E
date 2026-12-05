// Draws the /status line chart as a PNG. Uses the bundled Inter font so the text
// looks the same on any host, even one with no fonts installed.
const path = require('node:path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

GlobalFonts.registerFromPath(path.join(__dirname, 'fonts', 'Inter-Medium.ttf'), 'StatusInter');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts', 'Inter-SemiBold.ttf'), 'StatusInterBold');

const WIDTH = 1000;
const HEIGHT = 440;
const PAD = { top: 84, right: 40, bottom: 56, left: 96 };
const THEME = {
    background: '#232428',
    grid: '#34363c',
    axis: '#9a9ca3',
    legendBox: '#1b1c1f',
    legendText: '#f2f3f5',
    empty: '#80848e',
};

const GRID_LINES = 4;

/** Picks a tidy gap between grid lines (1, 2, 2.5 or 5 × 10ⁿ) so the labels are round numbers. */
function niceStep(max) {
    const raw = max / GRID_LINES;
    if (raw <= 0) return 25;
    const power = 10 ** Math.floor(Math.log10(raw));
    for (const m of [1, 2, 2.5, 5, 10]) {
        if (raw <= m * power) return m * power;
    }
    return 10 * power;
}

const formatNumber = (v) => String(Number(v.toFixed(2)));

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/**
 * Smooth line through the points that never overshoots (monotone cubic), so a spike
 * doesn't make the line dip below zero like a plain curve would.
 */
function smoothLine(ctx, pts) {
    const n = pts.length;
    if (n === 1) {
        ctx.moveTo(pts[0].x - 3, pts[0].y);
        ctx.lineTo(pts[0].x + 3, pts[0].y);
        return;
    }
    const dx = [], slope = [];
    for (let i = 0; i < n - 1; i++) {
        dx[i] = pts[i + 1].x - pts[i].x || 1e-6;
        slope[i] = (pts[i + 1].y - pts[i].y) / dx[i];
    }
    const tangent = [slope[0]];
    for (let i = 1; i < n - 1; i++) {
        tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
    }
    tangent[n - 1] = slope[n - 2];
    for (let i = 0; i < n - 1; i++) {
        if (slope[i] === 0) { tangent[i] = 0; tangent[i + 1] = 0; continue; }
        const a = tangent[i] / slope[i], b = tangent[i + 1] / slope[i];
        const h = a * a + b * b;
        if (h > 9) {
            const t = 3 / Math.sqrt(h);
            tangent[i] = t * a * slope[i];
            tangent[i + 1] = t * b * slope[i];
        }
    }
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < n - 1; i++) {
        const third = dx[i] / 3;
        ctx.bezierCurveTo(
            pts[i].x + third, pts[i].y + tangent[i] * third,
            pts[i + 1].x - third, pts[i + 1].y - tangent[i + 1] * third,
            pts[i + 1].x, pts[i + 1].y,
        );
    }
}

/**
 * @param {object} opts
 * @param {{ label: string, colour: string, dots?: boolean, points: { t: number, value: number|null }[] }[]} opts.series
 * @param {number} opts.windowMs  How far back the chart goes (e.g. 30 minutes)
 * @param {string} [opts.unit]    Shown after the numbers on the left, e.g. "ms"
 * @param {number} [opts.now]
 * @returns {Buffer} PNG
 */
function renderChart({ series, windowMs, unit = 'ms', now = Date.now() }) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext('2d');
    const plot = { x: PAD.left, y: PAD.top, w: WIDTH - PAD.left - PAD.right, h: HEIGHT - PAD.top - PAD.bottom };
    const start = now - windowMs;

    ctx.fillStyle = THEME.background;
    roundedRect(ctx, 0, 0, WIDTH, HEIGHT, 18);
    ctx.fill();

    const values = series.flatMap(s => s.points.filter(p => p.t >= start - 60_000).map(p => p.value)).filter(v => v != null);
    const step = niceStep(Math.max(0, ...values) * 1.1);
    const top = step * GRID_LINES;
    const y = (v) => plot.y + plot.h - (v / top) * plot.h;
    const x = (t) => plot.x + ((t - start) / windowMs) * plot.w;

    // Grid lines and numbers on the left.
    ctx.font = '19px StatusInter';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let i = 0; i <= GRID_LINES; i++) {
        const value = step * i;
        const gy = y(value);
        ctx.strokeStyle = THEME.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(plot.x, Math.round(gy) + 0.5);
        ctx.lineTo(plot.x + plot.w, Math.round(gy) + 0.5);
        ctx.stroke();
        ctx.fillStyle = THEME.axis;
        ctx.fillText(`${formatNumber(value)} ${unit}`, plot.x - 14, gy);
    }

    // Time labels along the bottom: 30m, 25m ... Now.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const minutes = Math.round(windowMs / 60_000);
    const labelEvery = minutes > 30 ? 10 : 5;
    for (let m = minutes; m >= 0; m -= labelEvery) {
        ctx.fillText(m === 0 ? 'Now' : `${m}m`, x(now - m * 60_000), plot.y + plot.h + 16);
    }

    // The lines themselves. Gaps (null readings) split a line in two.
    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.x - 2, plot.y - 10, plot.w + 4, plot.h + 12);
    ctx.clip();
    for (const s of series) {
        const runs = [[]];
        for (const p of s.points.filter(p => p.t >= start - 60_000).sort((a, b) => a.t - b.t)) {
            if (p.value == null) { if (runs.at(-1).length) runs.push([]); continue; }
            runs.at(-1).push({ x: x(p.t), y: y(p.value) });
        }
        ctx.strokeStyle = s.colour;
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const run of runs.filter(r => r.length)) {
            ctx.beginPath();
            smoothLine(ctx, run);
            ctx.stroke();
            if (s.dots) {
                ctx.fillStyle = s.colour;
                for (const p of run) {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
    ctx.restore();

    if (!values.length) {
        ctx.fillStyle = THEME.empty;
        ctx.font = '22px StatusInter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Collecting data, check back in a minute', plot.x + plot.w / 2, plot.y + plot.h / 2);
    }

    // Legend in the top right.
    ctx.font = '19px StatusInterBold';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const items = series.map(s => ({ ...s, width: 16 + 10 + ctx.measureText(s.label).width }));
    const gap = 26;
    const boxW = items.reduce((sum, i) => sum + i.width, 0) + gap * (items.length - 1) + 36;
    const boxH = 46;
    const boxX = WIDTH - PAD.right - boxW;
    const boxY = 20;
    ctx.fillStyle = THEME.legendBox;
    roundedRect(ctx, boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    let lx = boxX + 18;
    for (const item of items) {
        ctx.fillStyle = item.colour;
        ctx.fillRect(lx, boxY + boxH / 2 - 8, 16, 16);
        ctx.fillStyle = THEME.legendText;
        ctx.fillText(item.label, lx + 26, boxY + boxH / 2 + 1);
        lx += item.width + gap;
    }

    return canvas.toBuffer('image/png');
}

module.exports = { renderChart };
