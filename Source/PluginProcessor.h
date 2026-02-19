/*
  ==============================================================================

    PluginProcessor.h - 3DStort saturation plugin

  ==============================================================================
*/

#pragma once

#include <JuceHeader.h>
#include "SaturationEngine.h"
#include "AnalysisFifo.h"

namespace webview_plugin
{

class ThreeDStortAudioProcessor : public juce::AudioProcessor
{
public:
    ThreeDStortAudioProcessor();
    ~ThreeDStortAudioProcessor() override;

    void prepareToPlay(double sampleRate, int samplesPerBlock) override;
    void releaseResources() override;

#ifndef JucePlugin_PreferredChannelConfigurations
    bool isBusesLayoutSupported(const BusesLayout& layouts) const override;
#endif

    void processBlock(juce::AudioBuffer<float>&, juce::MidiBuffer&) override;

    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override;

    const juce::String getName() const override;
    bool acceptsMidi() const override { return false; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 0.0; }

    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram(int) override {}
    const juce::String getProgramName(int) override { return {}; }
    void changeProgramName(int, const juce::String&) override {}

    void getStateInformation(juce::MemoryBlock& destData) override;
    void setStateInformation(const void* data, int sizeInBytes) override;

    juce::AudioProcessorValueTreeState apvts;
    AnalysisFifo analysisFifo;

    std::atomic<int> saturationTypeIndex{ 0 };
    std::atomic<float> driveValue{ 2.0f };
    std::atomic<float> mixValue{ 1.0f };
    std::atomic<float> outputGainValue{ 0.5f };

    static constexpr size_t scopeSize = AnalysisFifo::scopeSize;

private:
    juce::AudioParameterBool& bypass;
    juce::AudioParameterChoice* typeParam{ nullptr };
    juce::AudioParameterFloat* driveParam{ nullptr };
    juce::AudioParameterFloat* mixParam{ nullptr };
    juce::AudioParameterFloat* outputGainParam{ nullptr };

    SaturationEngine saturationEngine;
    juce::LinearSmoothedValue<float> outputGainSmoothed;

    void updateAtomicParams();
    void prepareAnalysis(juce::dsp::AudioBlock<float> preBlock, juce::dsp::AudioBlock<float> postBlock);

    juce::UndoManager undoManager;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(ThreeDStortAudioProcessor)
};

} // namespace webview_plugin
