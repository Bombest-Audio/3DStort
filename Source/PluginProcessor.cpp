/*
  ==============================================================================

    PluginProcessor.cpp - 3DStort saturation plugin

  ==============================================================================
*/

#include "PluginProcessor.h"
#include "PluginEditor.h"
#include "ParameterIDs.h"

namespace webview_plugin
{

namespace
{
    auto createParameterLayout()
    {
        juce::AudioProcessorValueTreeState::ParameterLayout layout;

        layout.add(std::make_unique<juce::AudioParameterBool>(
            id::BYPASS, "Bypass", false, juce::AudioParameterBoolAttributes{}));

        juce::StringArray typeChoices = SaturationEngine::getTypeNames();
        layout.add(std::make_unique<juce::AudioParameterChoice>(
            id::TYPE, "Type", typeChoices, 1));

        layout.add(std::make_unique<juce::AudioParameterFloat>(
            id::DRIVE, "Drive",
            juce::NormalisableRange<float>(0.1f, 20.0f, 0.01f, 0.5f), 2.0f));

        layout.add(std::make_unique<juce::AudioParameterFloat>(
            id::MIX, "Mix",
            juce::NormalisableRange<float>(0.0f, 1.0f, 0.01f), 1.0f));

        layout.add(std::make_unique<juce::AudioParameterFloat>(
            id::OUTPUT_GAIN, "Output",
            juce::NormalisableRange<float>(0.0f, 2.0f, 0.01f), 0.5f));

        return layout;
    }
}

ThreeDStortAudioProcessor::ThreeDStortAudioProcessor()
#ifndef JucePlugin_PreferredChannelConfigurations
    : AudioProcessor(BusesProperties()
          .withInput("Input", juce::AudioChannelSet::stereo(), true)
          .withOutput("Output", juce::AudioChannelSet::stereo(), true))
#endif
    , apvts(*this, &undoManager, "APVTS", createParameterLayout())
    , bypass(*dynamic_cast<juce::AudioParameterBool*>(apvts.getParameter(id::BYPASS.getParamID())))
    , typeParam(dynamic_cast<juce::AudioParameterChoice*>(apvts.getParameter(id::TYPE.getParamID())))
    , driveParam(dynamic_cast<juce::AudioParameterFloat*>(apvts.getParameter(id::DRIVE.getParamID())))
    , mixParam(dynamic_cast<juce::AudioParameterFloat*>(apvts.getParameter(id::MIX.getParamID())))
    , outputGainParam(dynamic_cast<juce::AudioParameterFloat*>(apvts.getParameter(id::OUTPUT_GAIN.getParamID())))
    , outputGainSmoothed(0.5f)
{
}

ThreeDStortAudioProcessor::~ThreeDStortAudioProcessor()
{
}

const juce::String ThreeDStortAudioProcessor::getName() const
{
    return JucePlugin_Name;
}

void ThreeDStortAudioProcessor::prepareToPlay(double sampleRate, int samplesPerBlock)
{
    saturationEngine.prepare(sampleRate, samplesPerBlock);
    outputGainSmoothed.reset(sampleRate, 0.01);
}

void ThreeDStortAudioProcessor::releaseResources()
{
}

#ifndef JucePlugin_PreferredChannelConfigurations
bool ThreeDStortAudioProcessor::isBusesLayoutSupported(const BusesLayout& layouts) const
{
    if (layouts.getMainOutputChannelSet() == juce::AudioChannelSet::mono()
        || layouts.getMainOutputChannelSet() == juce::AudioChannelSet::stereo())
    {
        return layouts.getMainOutputChannelSet() == layouts.getMainInputChannelSet();
    }
    return false;
}
#endif

void ThreeDStortAudioProcessor::updateAtomicParams()
{
    saturationTypeIndex.store(typeParam ? typeParam->getIndex() : 0);
    driveValue.store(driveParam ? driveParam->get() : 2.0f);
    mixValue.store(mixParam ? mixParam->get() : 1.0f);
    outputGainValue.store(outputGainParam ? outputGainParam->get() : 0.5f);
}

void ThreeDStortAudioProcessor::prepareAnalysis(juce::dsp::AudioBlock<float> preBlock,
                                                juce::dsp::AudioBlock<float> postBlock)
{
    const int numSamples = static_cast<int>(juce::jmin(preBlock.getNumSamples(), postBlock.getNumSamples()));
    for (int i = 0; i < numSamples; ++i)
    {
        float pre = 0.5f * (preBlock.getChannelPointer(0)[i] + preBlock.getChannelPointer(1)[i]);
        float post = 0.5f * (postBlock.getChannelPointer(0)[i] + postBlock.getChannelPointer(1)[i]);
        analysisFifo.push(pre, post);
    }
}

void ThreeDStortAudioProcessor::processBlock(juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midiMessages)
{
    juce::ScopedNoDenormals noDenormals;
    juce::ignoreUnused(midiMessages);

    const int totalInputChannels = getTotalNumInputChannels();
    const int totalOutputChannels = getTotalNumOutputChannels();
    const int numSamples = buffer.getNumSamples();

    for (auto i = totalInputChannels; i < totalOutputChannels; ++i)
        buffer.clear(i, 0, numSamples);

    if (bypass.get())
        return;

    updateAtomicParams();

    const auto type = SaturationEngine::typeFromIndex(saturationTypeIndex.load());
    const float drive = driveValue.load();
    const float mix = mixValue.load();

    juce::AudioBuffer<float> dryBuffer(buffer.getNumChannels(), buffer.getNumSamples());
    dryBuffer.makeCopyOf(buffer);

    juce::dsp::AudioBlock<float> block(buffer);
    juce::dsp::AudioBlock<float> dryBlock(dryBuffer);

    for (int ch = 0; ch < juce::jmin(static_cast<int>(block.getNumChannels()), 2); ++ch)
    {
        auto* ptr = block.getChannelPointer(ch);
        auto* dryPtr = dryBlock.getChannelPointer(ch);

        for (int i = 0; i < numSamples; ++i)
        {
            ptr[i] = saturationEngine.processSample(dryPtr[i], type, drive, mix);
        }
    }

    prepareAnalysis(dryBlock, block);

    outputGainSmoothed.setTargetValue(outputGainParam ? outputGainParam->get() : 0.5f);
    for (int i = 0; i < numSamples; ++i)
    {
        const float g = outputGainSmoothed.getNextValue();
        for (int ch = 0; ch < buffer.getNumChannels(); ++ch)
            buffer.getWritePointer(ch)[i] *= g;
    }
}

bool ThreeDStortAudioProcessor::hasEditor() const
{
    return true;
}

juce::AudioProcessorEditor* ThreeDStortAudioProcessor::createEditor()
{
    return new ThreeDStortAudioProcessorEditor(*this, undoManager);
}

void ThreeDStortAudioProcessor::getStateInformation(juce::MemoryBlock& destData)
{
    juce::MemoryOutputStream mos(destData, true);
    apvts.state.writeToStream(mos);
}

void ThreeDStortAudioProcessor::setStateInformation(const void* data, int sizeInBytes)
{
    auto tree = juce::ValueTree::readFromData(data, sizeInBytes);
    if (tree.isValid())
        apvts.replaceState(tree);
}

} // namespace webview_plugin

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new webview_plugin::ThreeDStortAudioProcessor();
}
