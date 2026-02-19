/**
 * 3DStort - Educational Saturation Plugin UI
 */

import * as Juce from './juce/index.js';
import { drawTransferCurve } from './transferCurve.js';
import { drawWaveform } from './waveformScope.js';
import { drawSpectrograph } from './spectrograph.js';
import { renderEducation } from './educationPanel.js';

const SATURATION_NAMES = [
    'Hard Clip', 'Tanh (Soft)', 'Atan', 'Cubic', 'Wavefolder', 'Asymmetric',
];

const hasJuce = typeof window !== 'undefined' && window.__JUCE__;

let driveSlider, mixSlider, outputSlider, bypassCheck, typeSelect;
let transferCanvas, waveformCanvas, spectrographCanvas, educationEl;
let lastAnalysis = null;
let animId = null;

function getAnalysisFromHost() {
    if (!hasJuce || !window.__JUCE__?.backend) return Promise.resolve(null);
    try {
        const fn = Juce.getNativeFunction('getAnalysis');
        return fn().then((r) => (typeof r === 'string' ? r : null)).catch(() => null);
    } catch (_) {
        return Promise.resolve(null);
    }
}

function driveNormToSlider(norm01) {
    return Math.round(100 * Math.sqrt(Math.max(0, norm01)));
}

function sliderToDriveNorm(sliderVal) {
    const t = Math.max(0, Math.min(100, sliderVal)) / 100;
    return t * t;
}

function driveNormToDisplay(norm01) {
    const min = 0.1, max = 20;
    return (min + (max - min) * Math.sqrt(Math.max(0, norm01))).toFixed(1);
}

function initControls() {
    driveSlider = document.getElementById('driveSlider');
    mixSlider = document.getElementById('mixSlider');
    outputSlider = document.getElementById('outputSlider');
    bypassCheck = document.getElementById('bypassCheck');
    typeSelect = document.getElementById('typeSelect');
    transferCanvas = document.getElementById('transferCurve');
    waveformCanvas = document.getElementById('waveformScope');
    spectrographCanvas = document.getElementById('spectrograph');
    educationEl = document.getElementById('educationContent');

    if (!typeSelect) return;

    SATURATION_NAMES.forEach((name, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = name;
        typeSelect.appendChild(opt);
    });

    if (hasJuce) {
        try {
            const driveState = Juce.getSliderState?.('DRIVE');
            const mixState = Juce.getSliderState?.('MIX');
            const outputState = Juce.getSliderState?.('OUTPUT_GAIN');
            const bypassState = Juce.getToggleState?.('BYPASS');
            const typeState = Juce.getComboBoxState?.('TYPE');

            if (driveState) {
                driveState.valueChangedEvent.addListener(() => {
                    const norm = driveState.getValue?.() ?? 0.01;
                    driveSlider.value = driveNormToSlider(norm);
                    document.getElementById('driveVal').textContent = driveNormToDisplay(norm);
                });
                driveSlider?.addEventListener('input', (e) => {
                    driveState.setValue?.(sliderToDriveNorm(parseInt(e.target.value, 10)));
                });
            }
            if (mixState) {
                mixState.valueChangedEvent?.addListener(() => {
                    const v = mixState.getValue?.() ?? 1;
                    mixSlider.value = Math.round(v * 100);
                    document.getElementById('mixVal').textContent = Math.round(v * 100) + '%';
                });
                mixSlider?.addEventListener('input', (e) => {
                    mixState.setValue?.(parseInt(e.target.value, 10) / 100);
                });
            }
            if (outputState) {
                outputState.valueChangedEvent?.addListener(() => {
                    const v = outputState.getValue?.() ?? 0.5;
                    outputSlider.value = Math.round(v * 50);
                    document.getElementById('outputVal').textContent = (v * 2).toFixed(2);
                });
                outputSlider?.addEventListener('input', (e) => {
                    outputState.setValue?.(parseInt(e.target.value, 10) / 100);
                });
            }
            if (bypassState) {
                bypassState.valueChangedEvent?.addListener(() => {
                    bypassCheck.checked = bypassState.getValue?.() ?? false;
                });
                bypassCheck?.addEventListener('change', (e) => {
                    bypassState.setValue?.(e.target.checked);
                });
            }
            if (typeState) {
                typeState.valueChangedEvent?.addListener(() => {
                    const idx = typeState.getChoiceIndex?.() ?? 0;
                    typeSelect.value = idx;
                    renderEducation(educationEl, idx);
                    drawTransferCurve(transferCanvas, idx, lastAnalysis?.drive ?? 2);
                });
                typeSelect?.addEventListener('change', (e) => {
                    typeState.setChoiceIndex?.(parseInt(e.target.value, 10));
                });
            }
        } catch (e) {
            console.warn('JUCE controls init:', e);
        }
    } else {
        driveSlider?.addEventListener('input', (e) => {
            const v = sliderValToDrive(parseInt(e.target.value, 10));
            document.getElementById('driveVal').textContent = v.toFixed(1);
        });
        mixSlider?.addEventListener('input', (e) => {
            document.getElementById('mixVal').textContent = e.target.value + '%';
        });
        outputSlider?.addEventListener('input', (e) => {
            document.getElementById('outputVal').textContent = (parseInt(e.target.value, 10) / 50).toFixed(2);
        });
        typeSelect?.addEventListener('change', (e) => {
            renderEducation(educationEl, parseInt(e.target.value, 10));
        });
    }

    renderEducation(educationEl, 0);
}

function updateVisualizations() {
    if (lastAnalysis) {
        const typeIdx = lastAnalysis.typeIndex ?? 0;
        const drive = lastAnalysis.drive ?? 2;
        drawTransferCurve(transferCanvas, typeIdx, drive);
        drawWaveform(waveformCanvas, lastAnalysis.waveformPre, lastAnalysis.waveformPost);
        drawSpectrograph(spectrographCanvas, lastAnalysis.levelsPre, lastAnalysis.levelsPost);
    }
}

function pollAnalysis() {
    getAnalysisFromHost().then((jsonStr) => {
        if (jsonStr && typeof jsonStr === 'string') {
            try {
                lastAnalysis = JSON.parse(jsonStr);
                updateVisualizations();
            } catch (_) {}
        }
    });
}

function loop() {
    pollAnalysis();
    animId = requestAnimationFrame(loop);
}

document.addEventListener('DOMContentLoaded', () => {
    initControls();
    loop();
});
