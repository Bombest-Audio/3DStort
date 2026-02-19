/*
  ==============================================================================

    PluginEditor.cpp - 3DStort saturation plugin editor

  ==============================================================================
*/

#include "PluginProcessor.h"
#include "PluginEditor.h"
#include "ParameterIDs.h"

namespace webview_plugin
{

namespace
{
    auto streamToVector(juce::InputStream& stream)
    {
        std::vector<std::byte> result(static_cast<size_t>(stream.getTotalLength()));
        stream.setPosition(0);
        [[maybe_unused]] auto bytesRead = stream.read(result.data(), result.size());
        jassert(bytesRead == static_cast<ssize_t>(result.size()));
        return result;
    }

    const char* getMimeForExtension(const juce::String& extension)
    {
        static const std::unordered_map<juce::String, const char*> mimeMap = {
            { "htm", "text/html" },
            { "html", "text/html" },
            { "txt", "text/plain" },
            { "json", "application/json" },
            { "jpg", "image/jpeg" },
            { "jpeg", "image/jpeg" },
            { "svg", "image/svg+xml" },
            { "ico", "image/vnd.microsoft.icon" },
            { "png", "image/png" },
            { "css", "text/css" },
            { "map", "application/json" },
            { "js", "text/javascript" },
            { "woff2", "font/woff2" },
            { "glb", "model/gltf-binary" },
            { "gltf", "model/gltf+json" }
        };
        if (const auto it = mimeMap.find(extension.toLowerCase()); it != mimeMap.end())
            return it->second;
        return "application/octet-stream";
    }

    constexpr auto LOCAL_VITE_SERVER = "http://localhost:5174";
}

ThreeDStortAudioProcessorEditor::ThreeDStortAudioProcessorEditor(ThreeDStortAudioProcessor& p, juce::UndoManager& um)
    : AudioProcessorEditor(&p)
    , audioProcessor(p)
    , undoManager(um)
    , webView(getWebViewOptions())
    , webDriveAttachment(*audioProcessor.apvts.getParameter(id::DRIVE.getParamID()), webDriveRelay, &undoManager)
    , webMixAttachment(*audioProcessor.apvts.getParameter(id::MIX.getParamID()), webMixRelay, &undoManager)
    , webOutputGainAttachment(*audioProcessor.apvts.getParameter(id::OUTPUT_GAIN.getParamID()), webOutputGainRelay, &undoManager)
    , webBypassAttachment(*audioProcessor.apvts.getParameter(id::BYPASS.getParamID()), webBypassRelay, &undoManager)
    , webTypeAttachment(*audioProcessor.apvts.getParameter(id::TYPE.getParamID()), webTypeRelay, &undoManager)
{
    addAndMakeVisible(webView);
    webView.goToURL(LOCAL_VITE_SERVER);

    setResizable(true, true);
    setSize(1200, 700);
    startTimer(60);
}

ThreeDStortAudioProcessorEditor::~ThreeDStortAudioProcessorEditor()
{
    stopTimer();
}

juce::WebBrowserComponent::Options ThreeDStortAudioProcessorEditor::getWebViewOptions()
{
    juce::WebBrowserComponent::Options options;

    juce::WebBrowserComponent::Options::WinWebView2 winOptions;
    winOptions = winOptions.withUserDataFolder(juce::File::getSpecialLocation(juce::File::tempDirectory));

    auto resourceProvider = [this](const auto& url) { return getResource(url); };

    return options
        .withBackend(juce::WebBrowserComponent::Options::Backend::webview2)
        .withWinWebView2Options(winOptions)
        .withResourceProvider(resourceProvider, juce::URL{LOCAL_VITE_SERVER}.getOrigin())
        .withNativeIntegrationEnabled()
        .withInitialisationData("pluginVendor", ProjectInfo::companyName)
        .withInitialisationData("pluginName", ProjectInfo::projectName)
        .withInitialisationData("pluginVersion", ProjectInfo::versionString)
        .withNativeFunction(juce::Identifier{"webUndoRedo"}, [this](const juce::Array<juce::var>& args,
                                                                      juce::WebBrowserComponent::NativeFunctionCompletion completion)
            { webUndoRedo(args, std::move(completion)); })
        .withNativeFunction(juce::Identifier{"getAnalysis"}, [this](const juce::Array<juce::var>&,
                                                                   juce::WebBrowserComponent::NativeFunctionCompletion completion)
            { if (completion) completion(buildAnalysisJson()); })
        .withEventListener("undoRequest", [this](juce::var) { undoManager.undo(); })
        .withEventListener("redoRequest", [this](juce::var) { undoManager.redo(); })
        .withOptionsFrom(webDriveRelay)
        .withOptionsFrom(webMixRelay)
        .withOptionsFrom(webOutputGainRelay)
        .withOptionsFrom(webBypassRelay)
        .withOptionsFrom(webTypeRelay);
}

void ThreeDStortAudioProcessorEditor::resized()
{
    webView.setBounds(getLocalBounds());
}

juce::String ThreeDStortAudioProcessorEditor::buildAnalysisJson()
{
    juce::SpinLock::ScopedTryLockType lock(audioProcessor.analysisFifo.analysisLock);
    if (!lock.isLocked())
        return "{}";

    auto& fifo = audioProcessor.analysisFifo;

    juce::DynamicObject::Ptr obj = new juce::DynamicObject();

    juce::Array<juce::var> wp, wpost, lp, lpost;
    for (size_t i = 0; i < AnalysisFifo::scopeSize; ++i)
    {
        wp.add(fifo.waveformPreCopy[i]);
        wpost.add(fifo.waveformPostCopy[i]);
    }
    for (int i = 0; i < fifo.levelsPre.size(); ++i)
        lp.add(fifo.levelsPre[i]);
    for (int i = 0; i < fifo.levelsPost.size(); ++i)
        lpost.add(fifo.levelsPost[i]);

    obj->setProperty("waveformPre", juce::var(wp));
    obj->setProperty("waveformPost", juce::var(wpost));
    obj->setProperty("levelsPre", juce::var(lp));
    obj->setProperty("levelsPost", juce::var(lpost));
    obj->setProperty("typeIndex", audioProcessor.saturationTypeIndex.load());
    obj->setProperty("drive", audioProcessor.driveValue.load());

    return juce::JSON::toString(juce::var(obj.get()));
}

void ThreeDStortAudioProcessorEditor::timerCallback()
{
    // Analysis JSON is built on demand in getResource when /analysis is requested
}

std::optional<juce::WebBrowserComponent::Resource> ThreeDStortAudioProcessorEditor::getResource(const juce::String& url)
{
    juce::String resourceToRetrieve = (url == "/" || url.isEmpty()) ? "index.html" : url.fromFirstOccurrenceOf("/", false, false);

    if (resourceToRetrieve == "analysis" || resourceToRetrieve.startsWith("analysis?"))
    {
        juce::String json = buildAnalysisJson();
        juce::MemoryInputStream stream(json.toRawUTF8(), json.getNumBytesAsUTF8(), false);
        return juce::WebBrowserComponent::Resource{ streamToVector(stream), "application/json" };
    }

    auto resourceDir = getResourceDirectory();
    auto resourceFile = resourceDir.getChildFile(resourceToRetrieve);

    if (resourceToRetrieve.contains(".") && resourceFile.existsAsFile())
    {
        if (auto stream = resourceFile.createInputStream())
        {
            auto ext = resourceToRetrieve.fromLastOccurrenceOf(".", false, false);
            return juce::WebBrowserComponent::Resource{ streamToVector(*stream), getMimeForExtension(ext) };
        }
    }

    if (resourceToRetrieve == "index.html" || resourceToRetrieve.isEmpty())
    {
        auto indexFile = resourceDir.getChildFile("index.html");
        if (indexFile.existsAsFile())
        {
            if (auto stream = indexFile.createInputStream())
                return juce::WebBrowserComponent::Resource{ streamToVector(*stream), "text/html" };
        }
    }

    return std::nullopt;
}

bool ThreeDStortAudioProcessorEditor::keyPressed(const juce::KeyPress& k)
{
    if (k.getModifiers().isCommandDown())
    {
        if (k.isKeyCode('Z'))
        {
            undoManager.undo();
            return true;
        }
        if (k.isKeyCode('Y'))
        {
            undoManager.redo();
            return true;
        }
    }
    return false;
}

void ThreeDStortAudioProcessorEditor::webUndoRedo(const juce::Array<juce::var>& args,
                                                  juce::WebBrowserComponent::NativeFunctionCompletion completion)
{
    if (args.size() > 0)
    {
        juce::String str = args[0].toString();
        if (str.isNotEmpty())
        {
            char keyVal = str[0];
            juce::KeyPress kp(keyVal, juce::ModifierKeys::ctrlModifier, 0);
            keyPressed(kp);
        }
    }
    if (completion)
        completion("OK");
}

juce::File getResourceDirectory()
{
    auto current = juce::File::getCurrentWorkingDirectory();
    juce::String projectName = ProjectInfo::projectName;
    while (current.getFileName() != projectName && current.exists())
        current = current.getParentDirectory();
    return current.getChildFile("Source/ui");
}

} // namespace webview_plugin
