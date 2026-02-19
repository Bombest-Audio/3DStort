/*
  ==============================================================================

    AnalysisFifo.h - Dual pre/post waveform and FFT for 3DStort visualization

  ==============================================================================
*/

#pragma once

#include <JuceHeader.h>

namespace webview_plugin
{

struct AnalysisFifo
{
    static constexpr auto fftOrder{ 11 };
    static constexpr auto fftSize{ 1 << fftOrder };
    static constexpr auto fftDataSize{ fftSize * 2 };
    static constexpr auto scopeSize{ 512 };

    juce::dsp::FFT forwardFFT{ fftOrder };
    juce::dsp::WindowingFunction<float> window{ fftSize, juce::dsp::WindowingFunction<float>::hann };

    std::array<float, scopeSize> waveformPre;
    std::array<float, scopeSize> waveformPost;
    std::array<float, fftSize> samplesPre;
    std::array<float, fftSize> samplesPost;
    std::array<float, fftDataSize> fftDataPre;
    std::array<float, fftDataSize> fftDataPost;

    int waveformIndex{ 0 };
    int fftIndexPre{ 0 };
    int fftIndexPost{ 0 };

    juce::Array<float> levelsPre;
    juce::Array<float> levelsPost;
    std::array<float, scopeSize> waveformPreCopy;
    std::array<float, scopeSize> waveformPostCopy;
    juce::SpinLock analysisLock;

    void push(float preSample, float postSample) noexcept
    {
        waveformPre[(size_t)waveformIndex] = preSample;
        waveformPost[(size_t)waveformIndex] = postSample;
        waveformIndex = (waveformIndex + 1) % scopeSize;

        samplesPre[(size_t)fftIndexPre] = preSample;
        samplesPost[(size_t)fftIndexPost] = postSample;
        ++fftIndexPre;
        ++fftIndexPost;

        if (fftIndexPre == fftSize)
        {
            fftIndexPre = 0;
            std::copy(samplesPre.begin(), samplesPre.end(), fftDataPre.begin());
            window.multiplyWithWindowingTable(fftDataPre.data(), fftSize);
            forwardFFT.performFrequencyOnlyForwardTransform(fftDataPre.data(), true);

            juce::SpinLock::ScopedTryLockType tryLock(analysisLock);
            if (tryLock.isLocked())
            {
                levelsPre.clearQuick();
                applyLogFreqMapping(fftDataPre, levelsPre);
                waveformPreCopy = waveformPre;
                waveformPostCopy = waveformPost;
            }
        }

        if (fftIndexPost == fftSize)
        {
            fftIndexPost = 0;
            std::copy(samplesPost.begin(), samplesPost.end(), fftDataPost.begin());
            window.multiplyWithWindowingTable(fftDataPost.data(), fftSize);
            forwardFFT.performFrequencyOnlyForwardTransform(fftDataPost.data(), true);

            juce::SpinLock::ScopedTryLockType tryLock(analysisLock);
            if (tryLock.isLocked())
            {
                levelsPost.clearQuick();
                applyLogFreqMapping(fftDataPost, levelsPost);
                waveformPreCopy = waveformPre;
                waveformPostCopy = waveformPost;
            }
        }
    }

    void applyLogFreqMapping(const std::array<float, fftDataSize>& fftData,
                             juce::Array<float>& outLevels)
    {
        constexpr int scopeSizeFft = fftSize / 4;
        constexpr auto mindB = -100.0f;
        constexpr auto maxdB = 0.0f;

        for (int i = 0; i < scopeSizeFft; ++i)
        {
            auto skewedProportionX = 1.0f - std::exp(std::log(1.0f - (float)i / (float)scopeSizeFft) * 0.2f);
            auto fftDataIndex = juce::jlimit(0, fftSize / 2, (int)(skewedProportionX * (float)fftSize * 0.5f));
            auto decibelsAtIndex = juce::Decibels::gainToDecibels(fftData.at(fftDataIndex));
            auto sourceValue = juce::jlimit(mindB, maxdB, decibelsAtIndex) - juce::Decibels::gainToDecibels((float)fftSize);
            auto level = juce::jmap(sourceValue, mindB, maxdB, 0.0f, 1.0f);
            level = juce::jlimit(0.0f, 1.0f, level);
            outLevels.add(level);
        }
    }
};

} // namespace webview_plugin
