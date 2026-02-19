/*
  ==============================================================================

    PluginEditor.h - 3DStort saturation plugin editor

  ==============================================================================
*/

#pragma once

#include <JuceHeader.h>
#include "PluginProcessor.h"
#include "ParameterIDs.h"

namespace webview_plugin
{

class ThreeDStortAudioProcessorEditor : public juce::AudioProcessorEditor,
                                        private juce::Timer
{
public:
    ThreeDStortAudioProcessorEditor(ThreeDStortAudioProcessor&, juce::UndoManager& um);
    ~ThreeDStortAudioProcessorEditor() override;

    void resized() override;
    void timerCallback() override;
    bool keyPressed(const juce::KeyPress& k) override;

private:
    std::optional<juce::WebBrowserComponent::Resource> getResource(const juce::String& url);
    juce::String buildAnalysisJson();
    void webUndoRedo(const juce::Array<juce::var>& args,
                     juce::WebBrowserComponent::NativeFunctionCompletion completion);

    ThreeDStortAudioProcessor& audioProcessor;
    juce::UndoManager& undoManager;

    juce::WebSliderRelay webDriveRelay{ id::DRIVE.getParamID() };
    juce::WebSliderRelay webMixRelay{ id::MIX.getParamID() };
    juce::WebSliderRelay webOutputGainRelay{ id::OUTPUT_GAIN.getParamID() };
    juce::WebToggleButtonRelay webBypassRelay{ id::BYPASS.getParamID() };
    juce::WebComboBoxRelay webTypeRelay{ id::TYPE.getParamID() };

    juce::WebBrowserComponent webView;
    juce::WebBrowserComponent::Options getWebViewOptions();

    juce::WebSliderParameterAttachment webDriveAttachment;
    juce::WebSliderParameterAttachment webMixAttachment;
    juce::WebSliderParameterAttachment webOutputGainAttachment;
    juce::WebToggleButtonParameterAttachment webBypassAttachment;
    juce::WebComboBoxParameterAttachment webTypeAttachment;

    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR(ThreeDStortAudioProcessorEditor)
};

juce::File getResourceDirectory();

} // namespace webview_plugin
