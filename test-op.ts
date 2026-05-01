import { GoogleGenAI, GenerateVideosOperation } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

async function test() {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const op = new GenerateVideosOperation();
    op.name = "models/veo-3.1-generate-preview/operations/vkjo68xrd4on";
    const op2 = await ai.operations.getVideosOperation({ operation: op });
    console.log("Op2:", JSON.stringify(op2, null, 2));
  } catch (e) {
    console.error(e);
  }
}
test();
