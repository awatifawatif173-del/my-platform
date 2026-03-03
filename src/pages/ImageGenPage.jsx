import { useState, useRef, useEffect } from "react";
import { Upload, Image as ImageIcon, Download, Sparkles, Loader2, Key } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import { GoogleGenAI } from "@google/genai";

export default function ImageGenPage() {
  const [prompt, setPrompt] = useState("");
  const [quality, setQuality] = useState("Ultra HD");
  const [lighting, setLighting] = useState("Studio");
  const [background, setBackground] = useState("Minimalist");
  
  const [productImage, setProductImage] = useState(null);
  const [productImagePreview, setProductImagePreview] = useState(null);
  const [referenceImage, setReferenceImage] = useState(null);
  const [referenceImagePreview, setReferenceImagePreview] = useState(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [buttonState, setButtonState] = useState("generate"); // "generate", "download", "modify"
  const [error, setError] = useState(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  const productInputRef = useRef(null);
  const referenceInputRef = useRef(null);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
        setHasApiKey(true);
      }
    };
    checkApiKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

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
    if (buttonState === "download") {
      if (generatedImage) {
        const a = document.createElement("a");
        a.href = generatedImage;
        a.download = "qas-generated-image.png";
        a.click();
      }
      return;
    }

    if (!prompt.trim()) {
      setError("Please enter a prompt.");
      return;
    }

    if (!hasApiKey) {
      setError("Please connect your Google Cloud API Key first.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setButtonState("generate");
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const finalPrompt = `Generate a high-quality product image. Quality: ${quality}. Lighting: ${lighting}. Background: ${background}. Description: ${prompt}`;

      if (productImagePreview || referenceImagePreview) {
        const parts = [];
        
        if (productImagePreview) {
          parts.push({
            inlineData: {
              data: productImagePreview.split(',')[1],
              mimeType: productImage?.type || 'image/jpeg',
            }
          });
        }
        
        if (referenceImagePreview) {
          parts.push({
            inlineData: {
              data: referenceImagePreview.split(',')[1],
              mimeType: referenceImage?.type || 'image/jpeg',
            }
          });
        }
        
        parts.push({ text: finalPrompt });

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: { parts },
          config: {
            imageConfig: {
              aspectRatio: "1:1"
            }
          }
        });

        let imageUrl = null;
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }

        if (imageUrl) {
          setGeneratedImage(imageUrl);
          setButtonState("download");
        } else {
          throw new Error("No image generated.");
        }
      } else {
        // Use Imagen 4.0 if no reference images
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: finalPrompt,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '1:1',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
          const base64EncodeString = response.generatedImages[0].image.imageBytes;
          const imageUrl = `data:image/jpeg;base64,${base64EncodeString}`;
          setGeneratedImage(imageUrl);
          setButtonState("download");
        } else {
          throw new Error("No image generated.");
        }
      }
    } catch (err) {
      console.error("Generation failed:", err);
      setError(err.message || "Failed to generate image. Please try again or check your prompt.");
      setButtonState("generate");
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
              
              {!hasApiKey && (
                <div className="mb-6 p-4 bg-primary/10 border border-primary/30 rounded-2xl flex flex-col items-center text-center">
                  <Key className="w-8 h-8 text-primary mb-2" />
                  <p className="text-sm text-gray-300 mb-4">Connect your Google Cloud API Key to access high-end image generation models.</p>
                  <button 
                    onClick={handleSelectKey}
                    className="px-6 py-2 bg-primary text-black font-bold rounded-full hover:bg-primary-hover transition-colors text-sm"
                  >
                    Connect API Key
                  </button>
                </div>
              )}

              {/* Upload Zones */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div 
                  onClick={() => productInputRef.current?.click()}
                  className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group relative overflow-hidden min-h-[120px]"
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
                    <Upload className="w-8 h-8 text-gray-400 group-hover:text-primary mb-2 transition-colors relative z-10" />
                  )}
                  <span className="text-sm font-medium text-gray-300 relative z-10">{productImagePreview ? 'Change Product' : 'Product Image'}</span>
                </div>
                
                <div 
                  onClick={() => referenceInputRef.current?.click()}
                  className="border-2 border-dashed border-white/20 rounded-2xl p-4 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-white/5 transition-all cursor-pointer group relative overflow-hidden min-h-[120px]"
                >
                  <input 
                    type="file" 
                    ref={referenceInputRef} 
                    className="hidden" 
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, setReferenceImage, setReferenceImagePreview)}
                  />
                  {referenceImagePreview ? (
                    <img src={referenceImagePreview} alt="Reference" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:opacity-30 transition-opacity" />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-gray-400 group-hover:text-primary mb-2 transition-colors relative z-10" />
                  )}
                  <span className="text-sm font-medium text-gray-300 relative z-10">{referenceImagePreview ? 'Change Reference' : 'Reference Image'}</span>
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

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm text-center">
                  {error}
                </div>
              )}

              {/* Action Button */}
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !hasApiKey}
                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg ${
                  buttonState === "download" 
                    ? "bg-white text-black hover:bg-gray-200" 
                    : "bg-primary text-black hover:bg-primary-hover hover:scale-[1.02] shadow-[0_0_20px_rgba(181,254,83,0.2)]"
                } disabled:opacity-70 disabled:hover:scale-100`}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing & Generating...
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
