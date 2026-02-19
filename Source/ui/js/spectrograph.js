/**
 * Bar spectrum (pre vs post) - log-scaled frequency display
 */

const PRE_COLOR = '#00d4aa';
const POST_COLOR = '#ff9f43';
const GRID_COLOR = '#2a2d35';

export function drawSpectrograph(canvas, levelsPre, levelsPost) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const halfH = h / 2;
    const pad = 24;

    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(0, 0, w, h);

    const plotH = halfH - pad - 4;
    const plotW = w - pad * 2;

    const drawBars = (levels, yOffset, color) => {
        if (!levels || levels.length === 0) return;
        const barW = Math.max(1, (plotW / levels.length) - 1);
        const grad = ctx.createLinearGradient(0, yOffset + plotH, 0, yOffset);
        grad.addColorStop(0, color + '22');
        grad.addColorStop(1, color);
        ctx.fillStyle = grad;

        for (let i = 0; i < levels.length; i++) {
            const lvl = Math.max(0, Math.min(1, levels[i]));
            const barH = lvl * plotH * 0.95;
            const x = pad + (i / levels.length) * plotW;
            const y = yOffset + plotH - barH;
            ctx.fillRect(x, y, barW, barH);
        }
    };

    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.stroke();

    ctx.fillStyle = '#9aa0a6';
    ctx.font = '10px "JetBrains Mono"';
    ctx.fillText('Pre', 6, pad + 12);
    ctx.fillText('Post', 6, halfH + pad + 12);

    drawBars(levelsPre, pad, PRE_COLOR);
    drawBars(levelsPost, halfH + 4, POST_COLOR);
}
