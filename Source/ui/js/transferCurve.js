/**
 * Transfer function visualization for saturation types
 */

const SATURATION_TYPES = [
    { name: 'Hard Clip', fn: (x, L) => Math.max(-L, Math.min(L, x)) },
    { name: 'Tanh', fn: (x, L) => L * Math.tanh(x / L) },
    { name: 'Atan', fn: (x, L) => (2 * L / Math.PI) * Math.atan(Math.PI * x / (2 * L)) },
    { name: 'Cubic', fn: (x, L) => {
        const s = x / L;
        if (Math.abs(s) >= 1) return (s > 0 ? 1 : -1) * L * (2/3);
        return L * (s - s * s * s / 3);
    }},
    { name: 'Wavefolder', fn: (x, L) => L * Math.sin(Math.PI * x / L) },
    { name: 'Asymmetric', fn: (x, L) => {
        const driven = x > 0 ? x / L : x * 0.6 / L;
        return L * Math.tanh(driven);
    }},
];

export function drawTransferCurve(canvas, typeIndex, drive) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const L = 1.0;
    const type = SATURATION_TYPES[typeIndex] || SATURATION_TYPES[0];

    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(0, 0, w, h);

    const pad = 32;
    const plotW = w - pad * 2;
    const plotH = h - pad * 2;

    ctx.strokeStyle = '#2a2d35';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.stroke();

    ctx.font = '11px "JetBrains Mono"';
    ctx.fillStyle = '#9aa0a6';
    ctx.fillText('out', 6, 18);
    ctx.fillText('in', w - 22, h - 6);

    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    const steps = 200;
    let first = true;
    for (let i = 0; i <= steps; i++) {
        const xNorm = (i / steps) * 2 - 1;
        const xDriven = xNorm * drive;
        const y = type.fn(xDriven, L);
        const px = pad + (xNorm + 1) / 2 * plotW;
        const py = h - pad - (y + 1) / 2 * plotH;
        if (first) {
            ctx.moveTo(px, py);
            first = false;
        } else {
            ctx.lineTo(px, py);
        }
    }
    ctx.stroke();

    ctx.strokeStyle = '#2a2d35';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad + plotW / 2, pad);
    ctx.lineTo(pad + plotW / 2, h - pad);
    ctx.moveTo(pad, pad + plotH / 2);
    ctx.lineTo(w - pad, pad + plotH / 2);
    ctx.stroke();
    ctx.setLineDash([]);
}
