/*
  ==============================================================================

    SaturationEngine.h - Multi-algorithm saturation for 3DStort

  ==============================================================================
*/

#pragma once

#include <JuceHeader.h>

namespace webview_plugin
{

enum class SaturationType
{
    HardClip = 0,
    Tanh,
    Atan,
    Cubic,
    Wavefolder,
    Asymmetric,
    NumTypes
};

class SaturationEngine
{
public:
    SaturationEngine();
    ~SaturationEngine() = default;

    void prepare(double sampleRate, int samplesPerBlock);
    void reset();

    float processSample(float x, SaturationType type, float drive, float mix) noexcept;
    float getTransferOutput(float input, SaturationType type, float drive) const noexcept;

    static juce::StringArray getTypeNames();
    static SaturationType typeFromIndex(int index);

private:
    float hardClip(float x, float L) const noexcept;
    float tanhSat(float x, float L) const noexcept;
    float atanSat(float x, float L) const noexcept;
    float cubicSat(float x, float L) const noexcept;
    float wavefolder(float x, float L) const noexcept;
    float asymmetric(float x, float L) const noexcept;

    float applySaturation(float x, SaturationType type, float drive) const noexcept;

    double sampleRate_{ 44100.0 };
    int blockSize_{ 512 };

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(SaturationEngine)
};

} // namespace webview_plugin
