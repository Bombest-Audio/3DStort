/**
 * Far Away 3D Volumetric Hardware UI
 * Three.js scene with PBR materials, HDR reflections, under-knob glow.
 */

import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

const MIN_ANGLE = -140;
const MAX_ANGLE = 140;
const ANGLE_RANGE = MAX_ANGLE - MIN_ANGLE;

const RHYTHM_LABELS = ['OFF', '1/8', '1/8D', '1/8T', '1/4', '1/4D', '1/4T', '1/2', '1/2D', '1/2T', '1', '1D', '1T'];
const RHYTHM_COUNT = RHYTHM_LABELS.length;

const COLORS = {
    faceplate: 0xc4a574,
    faceplateLight: 0xd4b896,
    knob: 0x1a1a1a,
    knobIndicator: 0xffffff,
    trim: 0x1a1a1a,
    glowWarm: 0xffaa66,
    glowIntensity: 0.4,
};

export default class FarAway3D {
    constructor(container, juceBridge) {
        this.container = container;
        this.juce = juceBridge;
        this.scene = new THREE.Scene();
        this.camera = null;
        this.renderer = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2(-1, -1);
        this.interactiveObjects = new Map();
        this.pmremGenerator = null;
        this.envMap = null;

        this.knobMeshes = [];
        this.glowMeshes = [];
        this.sliderHandle = null;
        this.sliderTrackBounds = null;

        this.draggingKnob = null;
        this.dragStartY = 0;
        this.dragStartValue = 0;
        this.draggingSlider = false;
    }

    async init() {
        this.canvas = document.createElement('canvas');
        this.canvas.style.display = 'block';
        this.canvas.style.width = '100%';
        this.canvas.style.height = '100%';
        this.container.appendChild(this.canvas);

        const antialias = true;
        const alpha = false;
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias, alpha });

        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.9;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        this.pmremGenerator.compileEquirectangular(this.renderer);

        await this.loadEnvironment();
        this.setupCamera();
        this.setupLighting();
        this.buildScene();
        this.setupResize();
        this.setupInteraction();

        if (this.juce) {
            this.bindJuceParameters();
        }

        this.animate(0);
    }

    async loadEnvironment() {
        try {
            const loader = new RGBELoader();
            this.envMap = await loader.loadAsync('assets/env.hdr');
            this.envMap.mapping = THREE.EquirectangularReflectionMapping;
        } catch (e) {
            this.envMap = this.createProceduralEnvMap();
        }
        this.scene.environment = this.pmremGenerator.fromEquirectangular(this.envMap).texture;
    }

    createProceduralEnvMap() {
        const width = 256;
        const height = 128;
        const data = new Uint8Array(width * height * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const i = (y * width + x) * 4;
                const v = 0.4 + 0.15 * Math.sin((y / height) * Math.PI);
                data[i] = Math.floor(120 * v);
                data[i + 1] = Math.floor(110 * v);
                data[i + 2] = Math.floor(95 * v);
                data[i + 3] = 255;
            }
        }
        const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        return texture;
    }

    setupCamera() {
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(38, aspect, 0.1, 100);
        this.camera.position.set(0, 1.2, 4);
        this.camera.lookAt(0, 0, 0);
    }

    setupLighting() {
        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
        keyLight.position.set(2, 3, 5);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 1024;
        keyLight.shadow.mapSize.height = 1024;
        this.scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0xffeedd, 0.2);
        fillLight.position.set(-2, -1, 3);
        this.scene.add(fillLight);

        const rimLight = new THREE.DirectionalLight(0xccddff, 0.25);
        rimLight.position.set(0, 2, -3);
        this.scene.add(rimLight);
    }

    buildScene() {
        const faceplate = this.createFaceplate();
        this.scene.add(faceplate);

        const knobConfig = [
            { paramId: 'GAIN', size: 'small', pos: [1.2, 0.05, 0.9], label: 'IN' },
            { paramId: 'WIDTH', size: 'small', pos: [1.5, 0.05, 0.9], label: 'OUT' },
            { paramId: 'MIX', size: 'small', pos: [1.8, 0.05, 0.9], label: 'MIX' },
            { paramId: 'SIZE', size: 'large', pos: [-0.4, 0.05, 0], label: 'DEPTH', hasGlow: true },
            { paramId: 'DAMP', size: 'large', pos: [0.4, 0.05, 0], label: 'TONE', hasGlow: true },
        ];

        for (const config of knobConfig) {
            const { mesh, glow } = this.createKnob(config);
            this.scene.add(mesh);
            this.knobMeshes.push({ mesh, ...config });
            if (glow) {
                this.scene.add(glow);
                this.glowMeshes.push(glow);
            }
        }

        const { track, handle } = this.createSlider();
        this.scene.add(track);
        this.scene.add(handle);
        this.sliderHandle = handle;
        this.sliderTrackBounds = { min: -1.8, max: 1.8, width: 3.6 };

        const logo = this.createLogo();
        this.scene.add(logo);

        const branding = this.createBranding();
        this.scene.add(branding);
    }

    createFaceplate() {
        const group = new THREE.Group();
        const geo = new THREE.PlaneGeometry(4.5, 3.2, 1, 1);
        const mat = new THREE.MeshPhysicalMaterial({
            color: COLORS.faceplate,
            metalness: 0.1,
            roughness: 0.6,
            envMap: this.scene.environment,
            envMapIntensity: 0.5,
            clearcoat: 0.1,
            clearcoatRoughness: 0.3,
        });
        const face = new THREE.Mesh(geo, mat);
        face.receiveShadow = true;
        face.rotation.x = -Math.PI / 2;
        group.add(face);

        const bevelGeo = new THREE.BoxGeometry(4.6, 0.08, 3.3);
        const bevelMat = new THREE.MeshPhysicalMaterial({
            color: COLORS.trim,
            metalness: 0.6,
            roughness: 0.3,
            envMap: this.scene.environment,
            envMapIntensity: 0.8,
        });
        const bevel = new THREE.Mesh(bevelGeo, bevelMat);
        bevel.position.y = -0.04;
        bevel.castShadow = true;
        group.add(bevel);

        return group;
    }

    createKnob(config) {
        const isLarge = config.size === 'large';
        const radius = isLarge ? 0.15 : 0.08;
        const height = isLarge ? 0.12 : 0.06;

        const group = new THREE.Group();
        group.position.set(...config.pos);

        const cylinderGeo = new THREE.CylinderGeometry(radius, radius * 1.02, height, 32);
        const knobMat = new THREE.MeshPhysicalMaterial({
            color: COLORS.knob,
            metalness: 0.7,
            roughness: 0.25,
            envMap: this.scene.environment,
            envMapIntensity: 1.0,
            clearcoat: 0.3,
            clearcoatRoughness: 0.2,
        });
        const knob = new THREE.Mesh(cylinderGeo, knobMat);
        knob.castShadow = true;
        knob.receiveShadow = true;
        knob.rotation.x = Math.PI / 2;
        group.add(knob);

        const indicatorGeo = new THREE.BoxGeometry(0.02, radius * 1.2, 0.01);
        const indicatorMat = new THREE.MeshPhysicalMaterial({ color: COLORS.knobIndicator, metalness: 0, roughness: 0.5 });
        const indicator = new THREE.Mesh(indicatorGeo, indicatorMat);
        indicator.position.set(0, radius * 0.9, height / 2 + 0.01);
        indicator.rotation.x = Math.PI / 2;
        group.add(indicator);
        group.userData.indicator = indicator;
        group.userData.paramId = config.paramId;

        let glow = null;
        if (config.hasGlow) {
            const glowLight = new THREE.PointLight(COLORS.glowWarm, 0.8, 0.5);
            glowLight.position.set(0, -0.08, 0);
            group.add(glowLight);

            const glowGeo = new THREE.CylinderGeometry(radius * 1.8, radius * 2.5, 0.06, 24);
            const glowMat = new THREE.MeshBasicMaterial({
                color: COLORS.glowWarm,
                transparent: true,
                opacity: 0.25,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
            });
            glow = new THREE.Mesh(glowGeo, glowMat);
            glow.rotation.x = Math.PI / 2;
            glow.position.set(config.pos[0], -0.03, config.pos[2]);
            glow.userData.knobGroup = group;
        }

        this.interactiveObjects.set(group, { type: 'knob', config });
        return { mesh: group, glow };
    }

    createSlider() {
        const trackGeo = new THREE.BoxGeometry(3.6, 0.04, 0.1);
        const trackMat = new THREE.MeshPhysicalMaterial({
            color: COLORS.knob,
            metalness: 0.5,
            roughness: 0.4,
            envMap: this.scene.environment,
        });
        const track = new THREE.Mesh(trackGeo, trackMat);
        track.position.set(0, -0.9, 0);
        track.castShadow = true;
        this.interactiveObjects.set(track, { type: 'sliderTrack' });

        const handleGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.08, 24);
        const handleMat = new THREE.MeshPhysicalMaterial({
            color: COLORS.knob,
            metalness: 0.6,
            roughness: 0.3,
            envMap: this.scene.environment,
        });
        const handle = new THREE.Mesh(handleGeo, handleMat);
        handle.rotation.x = Math.PI / 2;
        handle.position.set(0, -0.9, 0.06);
        handle.castShadow = true;
        this.interactiveObjects.set(handle, { type: 'slider' });

        return { track, handle };
    }

    createLogo() {
        const group = new THREE.Group();
        const rings = [0.08, 0.14, 0.2, 0.26];
        const ringMat = new THREE.MeshBasicMaterial({ color: COLORS.trim, side: THREE.DoubleSide });
        for (const r of rings) {
            const geo = new THREE.RingGeometry(r - 0.01, r, 32);
            const ring = new THREE.Mesh(geo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(-1.8, -1.3, 0.02);
            group.add(ring);
        }
        const dotGeo = new THREE.CircleGeometry(0.02, 16);
        const dotMat = new THREE.MeshBasicMaterial({ color: 0xc41e3a });
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.rotation.x = -Math.PI / 2;
        dot.position.set(-1.8, -1.3, 0.03);
        group.add(dot);
        return group;
    }

    createBranding() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FAR AWAY', 128, 48);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            side: THREE.DoubleSide,
        });
        const geo = new THREE.PlaneGeometry(1.2, 0.3);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(1.6, -1.3, 0.02);
        mesh.rotation.x = -Math.PI / 2;
        return mesh;
    }

    valueToAngle(normalized) {
        return (MIN_ANGLE + normalized * ANGLE_RANGE) * (Math.PI / 180);
    }

    updateKnobRotation(group, normalized) {
        const angle = this.valueToAngle(normalized);
        if (group.userData.indicator) {
            group.userData.indicator.rotation.z = -angle;
        }
    }

    bindJuceParameters() {
        if (!this.juce) return;
        for (const { mesh, paramId } of this.knobMeshes) {
            try {
                const state = this.juce.getSliderState(paramId);
                if (!state) continue;
                this.updateKnobRotation(mesh, state.getNormalisedValue());
                state.valueChangedEvent.addListener(() => {
                    this.updateKnobRotation(mesh, state.getNormalisedValue());
                });
            } catch (e) {
                console.warn('Juce slider not found:', paramId);
            }
        }

        try {
            const comboState = this.juce.getComboBoxState('RHYTHM');
            if (!comboState) return;
            const index = comboState.getChoiceIndex();
            this.updateSliderPosition(index);
            comboState.valueChangedEvent.addListener(() => {
                this.updateSliderPosition(comboState.getChoiceIndex());
            });
        } catch (e) {
            console.warn('Juce combo RHYTHM not found');
        }
    }

    updateSliderPosition(index) {
        if (!this.sliderHandle || !this.sliderTrackBounds) return;
        const t = RHYTHM_COUNT > 1 ? index / (RHYTHM_COUNT - 1) : 0;
        const x = THREE.MathUtils.lerp(this.sliderTrackBounds.min, this.sliderTrackBounds.max, t);
        this.sliderHandle.position.x = x;
    }

    setupInteraction() {
        this.container.addEventListener('pointerdown', this.onPointerDown.bind(this));
        this.container.addEventListener('pointermove', this.onPointerMove.bind(this));
        this.container.addEventListener('pointerup', this.onPointerUp.bind(this));
        this.container.addEventListener('pointerleave', this.onPointerUp.bind(this));
    }

    getPointerNDC(event) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    onPointerDown(event) {
        this.getPointerNDC(event);
        this.raycaster.setFromCamera(this.mouse, this.camera);

        const targets = [...this.interactiveObjects.keys()];
        const hits = this.raycaster.intersectObjects(targets, true);

        for (const hit of hits) {
            let obj = hit.object;
            while (obj && !this.interactiveObjects.has(obj)) obj = obj.parent;
            if (!obj) continue;

            const info = this.interactiveObjects.get(obj);
            if (info.type === 'knob') {
                this.draggingKnob = { group: obj, config: info.config };
                this.dragStartY = event.clientY;
                try {
                    const state = this.juce.getSliderState(info.config.paramId);
                    this.dragStartValue = state.getNormalisedValue();
                    state.sliderDragStarted();
                } catch (e) {}
                return;
            }
            if (info.type === 'slider' || info.type === 'sliderTrack') {
                this.draggingSlider = true;
                this.updateSliderFromPointer(event);
                return;
            }
        }
    }

    onPointerMove(event) {
        if (this.draggingKnob) {
            const deltaY = (this.dragStartY - event.clientY) / 400;
            const newValue = Math.max(0, Math.min(1, this.dragStartValue + deltaY));
            this.dragStartValue = newValue;
            this.dragStartY = event.clientY;
            try {
                const state = this.juce.getSliderState(this.draggingKnob.config.paramId);
                state.setNormalisedValue(newValue);
                this.updateKnobRotation(this.draggingKnob.group, newValue);
            } catch (e) {}
            return;
        }
        if (this.draggingSlider) {
            this.updateSliderFromPointer(event);
        }
    }

    updateSliderFromPointer(event) {
        const rect = this.canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const index = Math.round(x * (RHYTHM_COUNT - 1));
        const clamped = Math.max(0, Math.min(RHYTHM_COUNT - 1, index));
        try {
            this.juce.getComboBoxState('RHYTHM').setChoiceIndex(clamped);
            this.updateSliderPosition(clamped);
        } catch (e) {}
    }

    onPointerUp() {
        if (this.draggingKnob) {
            try {
                const state = this.juce.getSliderState(this.draggingKnob.config.paramId);
                state.sliderDragEnded();
            } catch (e) {}
            this.draggingKnob = null;
        }
        this.draggingSlider = false;
    }

    setupResize() {
        const ro = new ResizeObserver(() => {
            const w = this.container.clientWidth;
            const h = this.container.clientHeight;
            this.camera.aspect = w / h;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(w, h);
        });
        ro.observe(this.container);
    }

    animate(time) {
        requestAnimationFrame((t) => this.animate(t));
        this.renderer.render(this.scene, this.camera);
    }
}
