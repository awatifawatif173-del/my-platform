import express from "express";
import { createServer as createViteServer } from "vite";
import { put } from "@vercel/blob";
import { google } from "googleapis";
import dotenv from "dotenv";
import { GoogleGenAI, VideoGenerationReferenceType } from "@google/genai";

dotenv.config();

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID;

async function getSheets() {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
    console.warn("GOOGLE_SERVICE_ACCOUNT_KEY is missing. Google Sheets integration will not work.");
    return null;
  }
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY),
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    const authClient = await auth.getClient();
    return google.sheets({ version: "v4", auth: authClient as any });
  } catch (error) {
    console.error("Failed to initialize Google Sheets client:", error);
    return null;
  }
}

async function appendToGoogleSheets(sheetName: string, data: any) {
  const sheets = await getSheets();
  if (!sheets || !SPREADSHEET_ID) return;
  const values = [Object.values(data)];

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A:Z`,
    valueInputOption: "USER_ENTERED",
    requestBody: { values },
  });
}

async function fetchFromGoogleSheets(sheetName: string) {
  const sheets = await getSheets();
  if (!sheets || !SPREADSHEET_ID) return [];
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A:Z`,
  });

  const [headers, ...rows] = response.data.values || [];
  if (!headers) return [];
  return rows.map((row) =>
    headers.reduce((obj: any, header: string, i: number) => {
      obj[header] = row[i] || "";
      return obj;
    }, {})
  );
}

async function updateGoogleSheets(sheetName: string, orderId: string, updates: any) {
  const sheets = await getSheets();
  if (!sheets || !SPREADSHEET_ID) return;
  const allData = await fetchFromGoogleSheets(sheetName);
  const rowIndex = allData.findIndex((row: any) => row.orderId === orderId);

  if (rowIndex === -1) throw new Error("Order not found");

  const actualRow = rowIndex + 2; // +2 for header + 1-indexed
  for (const [key, value] of Object.entries(updates)) {
    const allData2 = await fetchFromGoogleSheets(sheetName);
    const headers = Object.keys(allData2[0] || {});
    const colIndex = headers.indexOf(key);
    if (colIndex === -1) continue;

    const colLetter = String.fromCharCode(65 + colIndex);
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `${sheetName}!${colLetter}${actualRow}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [[value]] },
    });
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));

// API Routes
app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, quality, lighting, background, productImage, referenceImage } = req.body;
      
      const apiKey = (req.headers['x-api-key'] as string) || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "API key is missing. Please configure GEMINI_API_KEY or GOOGLE_API_KEY in your environment variables." });
      }
      
      const ai = new GoogleGenAI({ apiKey });
      const finalPrompt = `Generate a high-quality product image. Quality: ${quality}. Lighting: ${lighting}. Background: ${background}. Description: ${prompt}`;

      if (productImage || referenceImage) {
        const parts = [];
        
        if (productImage) {
          parts.push({
            inlineData: {
              data: productImage.data,
              mimeType: productImage.mimeType,
            }
          });
        }
        
        if (referenceImage) {
          parts.push({
            inlineData: {
              data: referenceImage.data,
              mimeType: referenceImage.mimeType,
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
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }

        if (imageUrl) {
          return res.status(200).json({ success: true, imageUrl });
        } else {
          throw new Error("No image generated.");
        }
      } else {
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
          return res.status(200).json({ success: true, imageUrl });
        } else {
          throw new Error("No image generated.");
        }
      }
    } catch (error) {
      console.error("Image generation error:", error);
      return res.status(500).json({ error: error.message || "Failed to generate image. Please check your prompt and try again." });
    }
  });

app.post("/api/generate-video", async (req, res) => {
  try {
    const { prompt, style, voice, productImage, actorImage, locationImage } = req.body;
    
    const apiKey = (req.headers['x-api-key'] as string) || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "API key is missing. Please configure GEMINI_API_KEY or GOOGLE_API_KEY in your environment variables, or connect your key in the app." });
    }
      
      const ai = new GoogleGenAI({ apiKey });
      
      const referenceImagesPayload = [];
      
      if (productImage) {
        referenceImagesPayload.push({
          image: {
            imageBytes: productImage.data,
            mimeType: productImage.mimeType,
          },
          referenceType: VideoGenerationReferenceType.ASSET,
        });
      }
      
      if (actorImage) {
        referenceImagesPayload.push({
          image: {
            imageBytes: actorImage.data,
            mimeType: actorImage.mimeType,
          },
          referenceType: VideoGenerationReferenceType.ASSET,
        });
      }
      
      if (locationImage) {
        referenceImagesPayload.push({
          image: {
            imageBytes: locationImage.data,
            mimeType: locationImage.mimeType,
          },
          referenceType: VideoGenerationReferenceType.ASSET,
        });
      }

      const finalPrompt = `Style: ${style}. Voice/Audio: ${voice}. Action: ${prompt}`;

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: finalPrompt,
        config: {
          numberOfVideos: 1,
          referenceImages: referenceImagesPayload.length > 0 ? referenceImagesPayload : undefined,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({operation: operation});
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      
      if (downloadLink) {
        const proxyUrl = `/api/video-proxy?uri=${encodeURIComponent(downloadLink)}`;
        return res.status(200).json({ success: true, videoUrl: proxyUrl });
      } else {
        throw new Error("No video generated.");
      }
    } catch (error) {
      console.error("Video generation error:", error);
      return res.status(500).json({ error: error.message || "Failed to generate video. Please check your prompt and try again." });
    }
  });

app.get("/api/video-proxy", async (req, res) => {
  try {
    const { uri } = req.query;
    if (!uri || typeof uri !== 'string') {
      return res.status(400).send("Missing URI");
    }

    const apiKey = (req.headers['x-api-key'] as string) || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      return res.status(500).send("API key is missing");
    }

      const response = await fetch(uri, {
        headers: {
          'x-goog-api-key': ((req.headers['x-api-key'] as string) || apiKey) as string,
        },
      });

      if (!response.ok) {
        return res.status(response.status).send("Failed to fetch video");
      }

      const contentType = response.headers.get('content-type');
      if (contentType) {
        res.setHeader('Content-Type', contentType);
      }

      if (response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        res.end();
      } else {
        res.status(500).send("No response body");
      }
    } catch (error) {
      console.error("Video proxy error:", error);
      res.status(500).send("Failed to proxy video");
    }
  });

  app.post("/api/submitForm", async (req, res) => {
    const {
      fullName,
      email,
      whatsapp,
      instagramAccount,
      selectedPlan,
      selectedFormat,
      videoLinks,
      videoMinutes,
      videoVision,
      calculatedPrice,
    } = req.body;

    if (!fullName || !email || !whatsapp || !selectedPlan || !selectedFormat) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const orderId = `Qas-${Date.now()}`;

    try {
      await appendToGoogleSheets("Orders", {
        orderId,
        fullName,
        email,
        whatsapp,
        instagramAccount,
        plan: selectedPlan.id,
        format: selectedFormat,
        videoLinks: videoLinks.join(", "),
        videoMinutes: videoMinutes.join(", "),
        videoVision,
        price: calculatedPrice,
        paymentStatus: "pending",
        createdAt: new Date().toISOString(),
        status: "pending",
      });

      return res.status(200).json({
        success: true,
        orderId,
        message: "Order submitted successfully",
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ error: "Failed to submit order" });
    }
  });

  app.post("/api/upload", express.raw({ type: "*/*", limit: "10mb" }), async (req, res) => {
    try {
      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return res.status(500).json({ error: "Vercel Blob token missing" });
      }
      const file = req.body;
      const filename = req.query.filename || "receipt.jpg";

      const blob = await put(`receipts/${Date.now()}-${filename}`, file, {
        access: "public",
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });

      return res.status(200).json({
        success: true,
        url: blob.url,
      });
    } catch (error) {
      console.error("Failed to upload receipt:", error);
      return res.status(500).json({ error: "Failed to upload receipt. Please try again." });
    }
  });

  app.post("/api/updatePayment", async (req, res) => {
    const { orderId, paymentMethod, paymentReceiptURL } = req.body;

    try {
      await updateGoogleSheets("Orders", orderId, {
        paymentMethod,
        paymentReceiptURL,
        paymentStatus: "submitted",
        paymentSubmittedAt: new Date().toISOString(),
      });

      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Failed to update payment status in Google Sheets:", error);
      return res.status(500).json({ error: "Failed to update payment status" });
    }
  });

  app.post("/api/authenticate", async (req, res) => {
    const { email, password } = req.body;

    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      return res.status(200).json({
        success: true,
        token: Buffer.from(`${email}:${Date.now()}`).toString("base64"),
      });
    }

    return res.status(401).json({ error: "Invalid credentials" });
  });

  app.get("/api/getDashboard", async (req, res) => {
    const token = req.headers.authorization?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Unauthorized" });

    try {
      const orders = await fetchFromGoogleSheets("Orders");
      return res.status(200).json({
        success: true,
        orders,
      });
    } catch (error) {
      return res.status(500).json({ error: "Failed to fetch orders" });
    }
  });

  app.post("/api/submitContact", async (req, res) => {
    const { firstName, lastName, email, message } = req.body;

    try {
      await appendToGoogleSheets("Contact", {
        firstName,
        lastName,
        email,
        message,
        submittedAt: new Date().toISOString(),
      });

      return res.status(200).json({ success: true });
    } catch (error) {
      return res.status(500).json({ error: "Failed to submit contact form" });
    }
  });

  app.post("/api/submitEditor", async (req, res) => {
    const {
      fullName,
      email,
      phone,
      portfolioLink,
      instagramAccount,
      workStudy,
      workPreference,
      expertise,
      canEdit30Monthly,
      canEdit48H,
    } = req.body;

    const referenceNumber = `EDIT-${Date.now()}`;

    try {
      await appendToGoogleSheets("Editors", {
        referenceNumber,
        fullName,
        email,
        phone,
        portfolioLink,
        instagramAccount,
        workStudy,
        workPreference,
        expertise,
        canEdit30Monthly,
        canEdit48H,
        submittedAt: new Date().toISOString(),
      });

      return res.status(200).json({
        success: true,
        referenceNumber,
        message: `Talab editor ttseft b najah. Numero reference: ${referenceNumber}`,
      });
    } catch (error) {
      return res.status(500).json({ error: "Failed to submit editor application" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile("index.html", { root: "dist" });
    });
  }

  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }

export default app;
