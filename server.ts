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

async function getAuthClient() {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_KEY is missing.");
  }
  const auth = new google.auth.GoogleAuth({
    credentials: JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY),
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  return await auth.getClient();
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '50mb' }));

// API Routes
app.post("/api/generate-image", async (req, res) => {
  try {
    const { prompt, quality, lighting, background } = req.body;
    
    const authClient = await getAuthClient();
    const projectId = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_KEY!).project_id;
    const location = "us-central1"; 
    
    const aiplatform = google.aiplatform({ version: 'v1', auth: authClient });
    
    const finalPrompt = `Generate a high-quality product image. Quality: ${quality}. Lighting: ${lighting}. Background: ${background}. Description: ${prompt}. (If the prompt is in Darija or Arabic, process it accurately.)`;

    const response = await aiplatform.projects.locations.publishers.models.predict({
      endpoint: `projects/${projectId}/locations/${location}/publishers/google/models/imagen-3.0-generate-001`,
      requestBody: {
        instances: [{ prompt: finalPrompt }],
        parameters: { sampleCount: 1 }
      }
    });

    const imageUrl = response.data.predictions[0].bytesBase64Encoded;
    return res.status(200).json({ success: true, imageUrl: `data:image/jpeg;base64,${imageUrl}` });
  } catch (error) {
    console.error("Image generation error:", error);
    return res.status(500).json({ error: "Failed to generate image." });
  }
});

  app.post("/api/generate-video", async (req, res) => {
    try {
      const { prompt, style, voice } = req.body;
      
      const authClient = await getAuthClient();
      const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS!);
      const projectId = credentials.project_id;
      const location = "us-central1"; 
      
      const accessToken = await (authClient as any).getAccessToken();

      const finalPrompt = `Style: ${style}. Voice/Audio: ${voice}. Action: ${prompt}. (If the prompt is in Darija or Arabic, process it accurately.)`;

      const response = await fetch(`https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/veo-001:predictLongRunning`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          instances: [{ prompt: finalPrompt }],
          parameters: { sampleCount: 1 }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Vertex AI Error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return res.status(200).json({ success: true, operationName: data.name });
    } catch (error: any) {
      console.error("Video generation error:", error);
      return res.status(500).json({ error: error.message || "Failed to generate video." });
    }
  });

app.get("/api/video-status/:operationName", async (req, res) => {
  try {
    const { operationName } = req.params;
    const authClient = await getAuthClient();
    const aiplatform = google.aiplatform({ version: 'v1', auth: authClient });
    
    const response = await aiplatform.projects.locations.operations.get({
      name: decodeURIComponent(operationName)
    });

    const operation = response.data;
    if (operation.done && operation.response?.generatedVideos?.[0]?.video?.uri) {
      const downloadLink = operation.response.generatedVideos[0].video.uri;
      const proxyUrl = `/api/video-proxy?uri=${encodeURIComponent(downloadLink)}`;
      return res.status(200).json({ ...operation, videoUrl: proxyUrl });
    }

    return res.status(200).json(operation);
  } catch (error: any) {
    console.error("Video status error:", error);
    return res.status(500).json({ error: error.message || "Failed to get video status." });
  }
});

app.get("/api/video-proxy", async (req, res) => {
  try {
    const { uri } = req.query;
    if (!uri || typeof uri !== 'string') {
      return res.status(400).send("Missing URI");
    }

    const authClient = await getAuthClient();
    const headers = await authClient.getRequestHeaders();

    const response = await fetch(uri, {
      headers: {
        ...headers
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
  } catch (error: any) {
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
