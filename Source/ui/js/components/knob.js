/**
 * Rotary knob component for Far Away UI.
 * Maps 0..1 normalized value to -140° to +140° rotation.
 * Vertical drag to change value.
 */

const MIN_ANGLE = -140;
const MAX_ANGLE = 140;
const ANGLE_RANGE = MAX_ANGLE - MIN_ANGLE;

export function createKnob(element, sliderState, options = {}) {
    const size = options.size || 'large';
    const sensitivity = options.sensitivity ?? 1;

    function valueToAngle(normalized) {
        return MIN_ANGLE + normalized * ANGLE_RANGE;
    }

    function angleToValue(angle) {
        const clamped = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, angle));
        return (clamped - MIN_ANGLE) / ANGLE_RANGE;
    }

    function updateRotation() {
        const normalized = sliderState.getNormalisedValue();
        const angle = valueToAngle(normalized);
        element.style.setProperty('--knob-rotation', `${angle}deg`);
    }

    let startY = 0;
    let startValue = 0;

    function onPointerDown(e) {
        e.preventDefault();
        startY = e.clientY;
        startValue = sliderState.getNormalisedValue();
        sliderState.sliderDragStarted();
        element.setPointerCapture(e.pointerId);
        element.addEventListener('pointermove', onPointerMove);
        element.addEventListener('pointerup', onPointerUp, { once: true });
    }

    function onPointerMove(e) {
        const deltaY = (startY - e.clientY) * sensitivity;
        const deltaValue = deltaY / 200;
        const newValue = Math.max(0, Math.min(1, startValue + deltaValue));
        sliderState.setNormalisedValue(newValue);
        startY = e.clientY;
        startValue = newValue;
        updateRotation();
    }

    function onPointerUp(e) {
        element.releasePointerCapture(e.pointerId);
        element.removeEventListener('pointermove', onPointerMove);
        sliderState.sliderDragEnded();
    }

    element.addEventListener('pointerdown', onPointerDown);
    sliderState.valueChangedEvent.addListener(updateRotation);
    updateRotation();

    return { updateRotation };
}
