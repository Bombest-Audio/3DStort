/**
 * Dual waveform oscilloscope (pre vs post)
 */

const PRE_COLOR = '#00d4aa';
const POST_COLOR = '#ff9f43';
const GRID_COLOR = '#2a2d35';

export function drawWaveform(canvas, waveformPre, waveformPost) {
    if (!canvas || !waveformPre || !waveformPost) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const halfH = h / 2;
    const pad = 24;

    ctx.fillStyle = '#0d0e12';
    ctx.fillRect(0, 0, w, h);

    const plotH = halfH - pad - 4;
    const plotW = w - pad * 2;

    const drawTrace = (samples, yOffset, color) => {
        if (!samples || samples.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const midY = yOffset + plotH / 2;
        for (let i = 0; i < samples.length; i++) {
            const x = pad + (i / (samples.length - 1)) * plotW;
            const y = midY - samples[i] * (plotH / 2) * 0.9;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    };

    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    for (let row = 0; row <= 2; row++) {
        const y = pad + (row * halfH);
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(w - pad, y);
        ctx.stroke();
    }

    ctx.fillStyle = '#9aa0a6';
    ctx.font = '10px "JetBrains Mono"';
    ctx.fillText('Pre', 6, pad + 12);
    ctx.fillText('Post', 6, halfH + pad + 12);

    drawTrace(waveformPre, pad, PRE_COLOR);
    drawTrace(waveformPost, halfH + 4, POST_COLOR);
}
