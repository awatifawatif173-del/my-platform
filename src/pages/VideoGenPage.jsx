import { useState } from "react";
import { Upload, Video, Download, Sparkles, Loader2, Play } from "lucide-react";
import Navbar from "../components/layout/Navbar";

export default function VideoGenPage() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Cinematic");
  const [voice, setVoice] = useState("Moroccan Darija - Male");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    
    try {
      // API Integration Stub for High-End Video Generation (e.g., Google Veo 3)
      /*
      const response = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          style,
          voice,
          resolution: '1080p',
          aspectRatio: '16:9',
          // include uploaded images/assets here
        })
      });
      const data = await response.json();
      setGeneratedVideo(data.videoUrl);
      */
      
      // Simulating API call
      await new Promise(resolve => setTimeout(resolve, 4000));
      setGeneratedVideo("https://www.w3schools.com/html/mov_bbb.mp4"); // Placeholder video
    } catch (error) {
      console.error("Generation failed:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-sans">
      <Navbar />
      
      <main className="pt-24 pb-16 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-12 animate-slide-up">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">AI Video Generator</h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Produce cinematic, highly realistic videos from text and images.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Controls */}
          <div className="lg:col-span-5 space-y-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
            <div className="p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl">
              
              {/* Upload Zones */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group">
                  <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors" />
                  <span className="text-xs font-medium text-gray-300">Product</span>
                </div>
                <div className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group">
                  <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors" />
                  <span className="text-xs font-medium text-gray-300">Actor</span>
                </div>
                <div className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group">
                  <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors" />
                  <span className="text-xs font-medium text-gray-300">Location</span>
                </div>
              </div>

              {/* Selectors */}
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Video Style</label>
                  <select 
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary outline-none appearance-none"
                  >
                    <option>Cinematic</option>
                    <option>UGC Ad</option>
                    <option>Realistic</option>
                    <option>3D Animation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Voice / Dialect</label>
                  <select 
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary outline-none appearance-none"
                  >
                    <option>Moroccan Darija - Male</option>
                    <option>Moroccan Darija - Female</option>
                    <option>English - Professional</option>
                    <option>French - Casual</option>
                    <option>No Voiceover</option>
                  </select>
                </div>
              </div>

              {/* Prompt Area */}
              <div className="mb-8">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Video Script & Action Prompt
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the camera movement, actions, and script..."
                  className="w-full h-32 bg-black/50 border border-white/10 rounded-2xl p-4 text-white placeholder-gray-500 focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none transition-all"
                />
              </div>

              {/* Action Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg bg-primary text-black hover:bg-primary-hover hover:scale-[1.02] shadow-[0_0_20px_rgba(181,254,83,0.2)] disabled:opacity-70 disabled:hover:scale-100"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating Video...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Generate Video
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="lg:col-span-7 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <div className="h-full min-h-[500px] rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md flex flex-col items-center justify-center overflow-hidden relative group p-4">
              {isGenerating ? (
                <div className="flex flex-col items-center text-primary">
                  <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4 shadow-[0_0_30px_rgba(181,254,83,0.5)]"></div>
                  <p className="font-medium animate-pulse">Rendering realistic video...</p>
                </div>
              ) : generatedVideo ? (
                <div className="w-full h-full flex flex-col items-center justify-center">
                  <div className="w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black relative aspect-video flex items-center justify-center">
                    <video 
                      src={generatedVideo} 
                      controls 
                      className="w-full h-full object-cover"
                      autoPlay
                      loop
                      muted
                    />
                  </div>
                  <button className="mt-6 px-8 py-3 rounded-full bg-white text-black font-bold flex items-center gap-2 hover:bg-gray-200 transition-colors">
                    <Download className="w-5 h-5" />
                    Download High-Quality Video
                  </button>
                </div>
              ) : (
                <div className="text-center text-gray-500 flex flex-col items-center">
                  <Video className="w-16 h-16 mb-4 opacity-50" />
                  <p>Your cinematic video will appear here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
