import { useState, useRef } from "react";
import { Upload, Image as ImageIcon, Download, Sparkles, Loader2 } from "lucide-react";
import Navbar from "../components/layout/Navbar";

export default function ImageGenPage() {
  const [prompt, setPrompt] = useState("");
  const [quality, setQuality] = useState("Ultra HD");
  const [lighting, setLighting] = useState("Studio");
  const [background, setBackground] = useState("Minimalist");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [buttonState, setButtonState] = useState("generate"); // "generate", "download", "modify"

  const handleGenerate = async () => {
    if (buttonState === "download") {
      // Handle download
      alert("Downloading high-res image...");
      return;
    }

    setIsGenerating(true);
    
    try {
      // API Integration Stub for High-End Image Generation
      // In a real scenario, this would call your backend or a service like Google's Imagen 3
      /*
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          quality,
          lighting,
          background,
          // include uploaded images here
        })
      });
      const data = await response.json();
      setGeneratedImage(data.imageUrl);
      */
      
      // Simulating API call
      await new Promise(resolve => setTimeout(resolve, 3000));
      setGeneratedImage("https://picsum.photos/seed/qas-ai-product/800/800");
      setButtonState("download");
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePromptChange = (e) => {
    setPrompt(e.target.value);
    if (generatedImage) {
      setButtonState("modify");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <Navbar />
      
      <main className="pt-24 pb-16 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-12 animate-slide-up">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">AI Product Image Generator</h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Create stunning, hyper-realistic product photography in seconds.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Controls */}
          <div className="lg:col-span-5 space-y-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl">
              
              {/* Upload Zones */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="border-2 border-dashed border-white/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group">
                  <Upload className="w-8 h-8 text-gray-400 group-hover:text-primary mb-2 transition-colors" />
                  <span className="text-sm font-medium text-gray-300">Product Image</span>
                </div>
                <div className="border-2 border-dashed border-white/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group">
                  <ImageIcon className="w-8 h-8 text-gray-400 group-hover:text-primary mb-2 transition-colors" />
                  <span className="text-sm font-medium text-gray-300">Reference Image</span>
                </div>
              </div>

              {/* Prompt Area */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Detailed Prompt (Darija supported)
                </label>
                <textarea
                  value={prompt}
                  onChange={handlePromptChange}
                  placeholder="Describe the scene, props, and vibe..."
                  className="w-full h-32 bg-black/50 border border-white/10 rounded-2xl p-4 text-white placeholder-gray-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none transition-all"
                />
              </div>

              {/* Selectors */}
              <div className="space-y-4 mb-8">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Quality</label>
                  <select 
                    value={quality}
                    onChange={(e) => setQuality(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary outline-none appearance-none"
                  >
                    <option>Ultra HD</option>
                    <option>4K</option>
                    <option>Realism</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Lighting</label>
                    <select 
                      value={lighting}
                      onChange={(e) => setLighting(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary outline-none appearance-none"
                    >
                      <option>Studio</option>
                      <option>Natural</option>
                      <option>Cinematic</option>
                      <option>Neon</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Background</label>
                    <select 
                      value={background}
                      onChange={(e) => setBackground(e.target.value)}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary outline-none appearance-none"
                    >
                      <option>Minimalist</option>
                      <option>Nature</option>
                      <option>Urban</option>
                      <option>Abstract</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg ${
                  buttonState === "download" 
                    ? "bg-white text-black hover:bg-gray-200" 
                    : "bg-primary text-black hover:bg-primary-hover hover:scale-[1.02] shadow-[0_0_20px_rgba(181,254,83,0.2)]"
                } disabled:opacity-70 disabled:hover:scale-100`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : buttonState === "download" ? (
                  <>
                    <Download className="w-5 h-5" />
                    Download High-Res
                  </>
                ) : buttonState === "modify" ? (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Modify / Generate
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Generate Image
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="lg:col-span-7 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <div className="h-full min-h-[500px] rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md flex items-center justify-center overflow-hidden relative group">
              {isGenerating ? (
                <div className="flex flex-col items-center text-primary">
                  <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4 shadow-[0_0_30px_rgba(181,254,83,0.5)]"></div>
                  <p className="font-medium animate-pulse">AI is crafting your image...</p>
                </div>
              ) : generatedImage ? (
                <img 
                  src={generatedImage} 
                  alt="Generated Product" 
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-gray-500 flex flex-col items-center">
                  <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                  <p>Your masterpiece will appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
