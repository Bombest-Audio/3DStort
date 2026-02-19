/*
  ==============================================================================

    SaturationEngine.cpp - Multi-algorithm saturation implementations

  ==============================================================================
*/

#include "SaturationEngine.h"
#include <cmath>

namespace webview_plugin
{

namespace
{
    constexpr float kDefaultLevel = 1.0f;
    constexpr float kPi = static_cast<float>(juce::MathConstants<float>::pi);
}

SaturationEngine::SaturationEngine()
{
}

void SaturationEngine::prepare(double sampleRate, int samplesPerBlock)
{
    sampleRate_ = sampleRate;
    blockSize_ = samplesPerBlock;
}

void SaturationEngine::reset()
{
}

float SaturationEngine::processSample(float x, SaturationType type, float drive, float mix) noexcept
{
    const float driven = x * drive;
    const float saturated = applySaturation(driven, type, drive);
    const float dryMix = 1.0f - mix;
    return dryMix * x + mix * saturated;
}

float SaturationEngine::getTransferOutput(float input, SaturationType type, float drive) const noexcept
{
    const float driven = input * drive;
    return applySaturation(driven, type, drive);
}

juce::StringArray SaturationEngine::getTypeNames()
{
    return {
        "Hard Clip",
        "Tanh (Soft)",
        "Atan",
        "Cubic",
        "Wavefolder",
        "Asymmetric"
    };
}

SaturationType SaturationEngine::typeFromIndex(int index)
{
    const int i = juce::jlimit(0, static_cast<int>(SaturationType::NumTypes) - 1, index);
    return static_cast<SaturationType>(i);
}

float SaturationEngine::hardClip(float x, float L) const noexcept
{
    return juce::jlimit(-L, L, x);
}

float SaturationEngine::tanhSat(float x, float L) const noexcept
{
    if (L < 0.0001f) return 0.0f;
    return L * std::tanh(x / L);
}

float SaturationEngine::atanSat(float x, float L) const noexcept
{
    if (L < 0.0001f) return 0.0f;
    return (2.0f * L / kPi) * std::atan(kPi * x / (2.0f * L));
}

float SaturationEngine::cubicSat(float x, float L) const noexcept
{
    if (L < 0.0001f) return 0.0f;
    const float s = x / L;
    const float absS = std::abs(s);
    if (absS >= 1.0f)
        return (s > 0 ? 1.0f : -1.0f) * L * (2.0f / 3.0f);
    return L * (s - s * s * s / 3.0f);
}

float SaturationEngine::wavefolder(float x, float L) const noexcept
{
    if (L < 0.0001f) return 0.0f;
    return L * std::sin(kPi * x / L);
}

float SaturationEngine::asymmetric(float x, float L) const noexcept
{
    if (L < 0.0001f) return 0.0f;
    const float posGain = 1.0f;
    const float negGain = 0.6f;
    const float driven = x > 0 ? x * posGain / L : x * negGain / L;
    return L * std::tanh(driven);
}

float SaturationEngine::applySaturation(float x, SaturationType type, float drive) const noexcept
{
    const float L = kDefaultLevel;

    switch (type)
    {
    case SaturationType::HardClip:   return hardClip(x, L);
    case SaturationType::Tanh:       return tanhSat(x, L);
    case SaturationType::Atan:      return atanSat(x, L);
    case SaturationType::Cubic:     return cubicSat(x, L);
    case SaturationType::Wavefolder: return wavefolder(x, L);
    case SaturationType::Asymmetric: return asymmetric(x, L);
    default:                        return hardClip(x, L);
    }
}

} // namespace webview_plugin
