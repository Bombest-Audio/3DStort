# 3DStort

Educational distortion and saturation plugin for physics/DSP learners. Built as a branch of [3DVerb](../3DVerb), it teaches different saturation types through real-time waveform and spectrum visualization.

## Features

- **6 saturation algorithms**: Hard Clip, Tanh, Atan, Cubic, Wavefolder, Asymmetric
- **Transfer function display**: See the input→output curve for each type
- **Dual waveform scope**: Compare pre- vs post-saturation waveform
- **Real-time spectrograph**: Log-scaled frequency bars (pre | post)
- **Educational panel**: Math formulas, physics, DSP notes, listening tips

## Build

1. Open `3DStort.jucer` in Projucer
2. Export for your platform (Xcode / Visual Studio)
3. Build the project

## UI Development

The UI runs on Vite (port 5174 to avoid conflict with 3DVerb on 5173):

```bash
cd Source/ui
npm install
npm run dev
```

Then open the plugin in a DAW—it loads the UI from `http://localhost:5174`.

## Parameters

- **Type**: Saturation algorithm (Hard Clip, Tanh, Atan, Cubic, Wavefolder, Asymmetric)
- **Drive**: Amount of gain before saturation (0.1–20)
- **Mix**: Dry/wet (0–100%)
- **Output**: Output gain (0–2)
- **Bypass**: Bypass the effect
