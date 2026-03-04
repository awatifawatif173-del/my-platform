/**
 * Service for interacting with the AI Backend API.
 * Protocol: OpenAI Chat Completions API
 */

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8999/v1/chat/completions";
const API_KEY = import.meta.env.VITE_API_KEY || "sk-123456";

export interface GenerateOptions {
  model: string;
  prompt: string;
  imageUrl?: string; // Optional base64 or URL
}

export async function generateContent(options: GenerateOptions) {
  const { model, prompt, imageUrl } = options;

  const messages: any[] = [{
    role: "user",
    content: imageUrl 
      ? [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: imageUrl } }
        ]
      : prompt
  }];

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 1.0,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }

  const data = await response.json();
  
  // Extract content from the specific path
  return data.choices[0].message.content;
}
