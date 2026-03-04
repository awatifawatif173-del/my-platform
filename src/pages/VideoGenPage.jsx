import { useState, useRef, useEffect } from "react";
import { Upload, Video, Download, Sparkles, Loader2, Play, Key } from "lucide-react";
import Navbar from "../components/layout/Navbar";

export default function VideoGenPage() {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Cinematic");
  const [voice, setVoice] = useState("Moroccan Darija - Male");
  
  const [productImage, setProductImage] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [actorImage, setActorImage] = useState(null);
  const [actorImagePreview, setActorImagePreview] = useState(null);
  const [locationImage, setLocationImage] = useState(null);
  const [locationImagePreview, setLocationImagePreview] = useState(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState(null);
  const [error, setError] = useState(null);
  const [customApiKey, setCustomApiKey] = useState("");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  useEffect(() => {
    const storedKey = localStorage.getItem("qasma_api_key");
    if (storedKey) {
      setCustomApiKey(storedKey);
    }
  }, []);

  const handleSaveApiKey = () => {
    localStorage.setItem("qasma_api_key", customApiKey);
    setShowApiKeyInput(false);
  };

  const productInputRef = useRef(null);
  const actorInputRef = useRef(null);
  const locationInputRef = useRef(null);

  const resizeImage = (file, maxWidth = 1024, maxHeight = 1024) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL(file.type || 'image/jpeg', 0.8));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e, setFile, setPreview) => {
    const file = e.target.files[0];
    if (file) {
      setFile(file);
      const resizedDataUrl = await resizeImage(file);
      setPreview(resizedDataUrl);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a video script/action prompt.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    
    try {
      const payload = {
        prompt,
        style,
        voice,
      };
      
      if (productImagePreview) {
        payload.productImage = {
          data: productImagePreview.split(',')[1],
          mimeType: productImage.type || 'image/jpeg',
        };
      }
      
      if (actorImagePreview) {
        payload.actorImage = {
          data: actorImagePreview.split(',')[1],
          mimeType: actorImage.type || 'image/jpeg',
        };
      }
      
      if (locationImagePreview) {
        payload.locationImage = {
          data: locationImagePreview.split(',')[1],
          mimeType: locationImage.type || 'image/jpeg',
        };
      }

      const response = await fetch('/api/generate-video', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          ...(customApiKey ? { 'x-api-key': customApiKey } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok && data.operationName) {
        pollVideoStatus(data.operationName);
      } else {
        throw new Error(data.error || "Failed to initiate video generation.");
      }
    } catch (err) {
      console.error("Generation failed:", err);
      setError(err.message || "Failed to generate video. Please try again or adjust your prompt.");
      setIsGenerating(false);
    }
  };

  const pollVideoStatus = async (operationName) => {
    try {
      const response = await fetch(`/api/video-status/${encodeURIComponent(operationName)}`);
      const data = await response.json();

      if (data.done) {
        if (data.videoUrl) {
          setGeneratedVideo(data.videoUrl);
          setIsGenerating(false);
        } else {
          throw new Error(data.error?.message || "Video generation failed.");
        }
      } else {
        // Continue polling
        setTimeout(() => pollVideoStatus(operationName), 10000);
      }
    } catch (err) {
      console.error("Polling failed:", err);
      setError(err.message || "Failed to check video status.");
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (generatedVideo) {
      const a = document.createElement("a");
      a.href = generatedVideo;
      a.download = "qas-generated-video.mp4";
      a.click();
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
              
              <div className="mb-6 p-4 bg-primary/10 border border-primary/30 rounded-2xl flex flex-col items-center text-center">
                <Key className="w-8 h-8 text-primary mb-2" />
                <p className="text-sm text-gray-300 mb-4">Connect your Google Cloud API Key to access Veo 3 video generation.</p>
                {!showApiKeyInput ? (
                  <button 
                    onClick={() => setShowApiKeyInput(true)}
                    className="px-6 py-2 bg-primary text-black font-bold rounded-full hover:bg-primary-hover transition-colors text-sm"
                  >
                    {customApiKey ? "Update API Key" : "Connect API Key"}
                  </button>
                ) : (
                  <div className="w-full flex flex-col gap-2">
                    <input 
                      type="password" 
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="Enter Google API Key"
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-2 text-white focus:border-primary outline-none"
                    />
                    <div className="flex gap-2 justify-center">
                      <button 
                        onClick={handleSaveApiKey}
                        className="px-4 py-2 bg-primary text-black font-bold rounded-full hover:bg-primary-hover transition-colors text-sm"
                      >
                        Save
                      </button>
                      <button 
                        onClick={() => setShowApiKeyInput(false)}
                        className="px-4 py-2 bg-white/10 text-white font-bold rounded-full hover:bg-white/20 transition-colors text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Upload Zones */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div 
                  onClick={() => productInputRef.current?.click()}
                  className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group relative overflow-hidden min-h-[100px]"
                >
                  <input 
                    type="file" 
                    ref={productInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setProductImage, setProductImagePreview)}
                  />
                  {productImagePreview ? (
                    <img src={productImagePreview} alt="Product" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-30 transition-opacity" />
                  ) : (
                    <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors relative z-10" />
                  )}
                  <span className="text-xs font-medium text-gray-300 relative z-10">{productImagePreview ? 'Change' : 'Product'}</span>
                </div>
                
                <div 
                  onClick={() => actorInputRef.current?.click()}
                  className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group relative overflow-hidden min-h-[100px]"
                >
                  <input 
                    type="file" 
                    ref={actorInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setActorImage, setActorImagePreview)}
                  />
                  {actorImagePreview ? (
                    <img src={actorImagePreview} alt="Actor" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-30 transition-opacity" />
                  ) : (
                    <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors relative z-10" />
                  )}
                  <span className="text-xs font-medium text-gray-300 relative z-10">{actorImagePreview ? 'Change' : 'Actor'}</span>
                </div>
                
                <div 
                  onClick={() => locationInputRef.current?.click()}
                  className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group relative overflow-hidden min-h-[100px]"
                >
                  <input 
                    type="file" 
                    ref={locationInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setLocationImage, setLocationImagePreview)}
                  />
                  {locationImagePreview ? (
                    <img src={locationImagePreview} alt="Location" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-30 transition-opacity" />
                  ) : (
                    <Upload className="w-6 h-6 text-gray-400 group-hover:text-primary mb-2 transition-colors relative z-10" />
                  )}
                  <span className="text-xs font-medium text-gray-300 relative z-10">{locationImagePreview ? 'Change' : 'Location'}</span>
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

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm text-center">
                  {error}
                </div>
              )}

              {/* Action Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg bg-primary text-black hover:bg-primary-hover hover:scale-[1.02] shadow-[0_0_20px_rgba(181,254,83,0.2)] disabled:opacity-70 disabled:hover:scale-100"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing & Generating...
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
                  <p className="text-xs text-gray-500 mt-2">This may take a few minutes</p>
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
                  <button 
                    onClick={handleDownload}
                    className="mt-6 px-8 py-3 rounded-full bg-white text-black font-bold flex items-center gap-2 hover:bg-gray-200 transition-colors"
                  >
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
