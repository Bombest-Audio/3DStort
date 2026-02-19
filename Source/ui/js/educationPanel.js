/**
 * Educational content for each saturation type
 */

const EDUCATION = [
    {
        name: 'Hard Clip',
        math: 'y = clamp(x, -L, L)',
        physics: 'Instant limiting at ±L. Sharp corners introduce high-frequency content. Generates odd harmonics (3rd, 5th, 7th...). Sounds harsh and digital.',
        dsp: 'Zero latency. Can use simd min/max. No oversampling needed for basic implementation.',
        listening: 'Classic "digital clip" character. Used for aggressive distortion and limiting.',
    },
    {
        name: 'Tanh (Soft)',
        math: 'y = L · tanh(x/L)',
        physics: 'Smooth nonlinearity. Models vacuum tube and magnetic tape saturation. Produces both even and odd harmonics. Soft knee reduces harshness.',
        dsp: 'std::tanh is typically fast. Lookup tables can reduce CPU. Oversampling helps with aliasing at high drive.',
        listening: 'Warm, musical, "analog" character. Industry standard for tube emulation.',
    },
    {
        name: 'Atan',
        math: 'y = (2L/π) · atan(πx/2L)',
        physics: 'Alternative soft clipper. Similar to tanh but with different harmonic balance. Slightly less "round" than tanh.',
        dsp: 'Often cheaper than tanh on some architectures. Similar aliasing behavior.',
        listening: 'Softer than hard clip, slightly different from tanh. Good for subtle saturation.',
    },
    {
        name: 'Cubic',
        math: 'y = x - x³/3  (for |x| < L)',
        physics: 'Polynomial waveshaping. Third-order term creates 2nd and 3rd harmonics. Chebyshev polynomials generalize this approach.',
        dsp: 'Very cheap: 3 muls + 1 add. Can alias heavily at high drive. Oversampling recommended.',
        listening: 'Warm but can get fizzy. Classic "soft clip" in many free plugins.',
    },
    {
        name: 'Wavefolder',
        math: 'y = L · sin(πx/L)',
        physics: 'Folding creates dense spectra. Each "fold" adds harmonics. Sine nonlinearity produces characteristic synth character.',
        dsp: 'Trig is relatively expensive. Folded waveform can have lots of high-freq content—filter after or oversample.',
        listening: '"Squelchy," metallic, Buchla-style. Great for sound design and synth bass.',
    },
    {
        name: 'Asymmetric',
        math: 'Different gains for x > 0 vs x < 0',
        physics: 'Models tube rectification and tape bias asymmetry. Even harmonics (2nd, 4th) from asymmetry. Adds "warmth" and "body."',
        dsp: 'Branched processing. Can use separate curves or sign-based gain.',
        listening: 'Thicker, warmer than symmetric saturation. Common in tape and tube emulators.',
    },
];

export function renderEducation(container, typeIndex) {
    if (!container) return;
    const info = EDUCATION[typeIndex] || EDUCATION[0];
    container.innerHTML = `
        <details open>
            <summary>Math</summary>
            <div class="formula">${info.math}</div>
        </details>
        <details>
            <summary>Physics</summary>
            <p>${info.physics}</p>
        </details>
        <details>
            <summary>DSP</summary>
            <p>${info.dsp}</p>
        </details>
        <details>
            <summary>Listening</summary>
            <p>${info.listening}</p>
        </details>
    `;
}
