/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Choose port from environment or default
const PORT = 3000;

async function startServer() {
  const app = express();

  // Middleware for JSON parsing with large limits to handle base64 image uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Shared Gemini client helper
  let ai: GoogleGenAI | null = null;
  const initGemini = () => {
    if (ai) return ai;
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn("⚠️ GEMINI_API_KEY environment variable is not defined.");
      return null;
    }
    ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    return ai;
  };

  // 1. API Route: Health check or diagnostics
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      hasApiKey: !!process.env.GEMINI_API_KEY,
    });
  });

  // 2. API Route: Core OMR Scanning endpoint
  app.post("/api/scan", async (req, res) => {
    try {
      const { image, questionCount = 20 } = req.body;

      if (!image) {
        return res.status(400).json({ error: "No image provided for OMR scanning." });
      }

      const client = initGemini();
      if (!client) {
        return res.status(500).json({
          error: "Gemini API key is missing. Please configure GEMINI_API_KEY in the Secrets panel in AI Studio.",
        });
      }

      // Check format of base64 image (could include standard header like "data:image/png;base64,...")
      let mimeType = "image/jpeg";
      let base64Data = image;

      if (image.startsWith("data:")) {
        const parts = image.split(",");
        const meta = parts[0];
        base64Data = parts[1];
        const match = meta.match(/data:([^;]+);/);
        if (match) {
          mimeType = match[1];
        }
      }

      const prompt = `Você é um leitor OMR (Optical Mark Recognition) especialista em cartões-resposta de exames e avaliações estudantis, como a OBMEP.
Sua tarefa é analisar rigorosamente a imagem fornecida (seja ela uma foto de câmera, escaneada ou cortada) do gabarito cartão-resposta, identificar onde ficam as respostas das questões de 1 a ${questionCount} e identificar o círculo marcado (pintado) com caneta azul, preta ou lápis escuro.

Estrutura específica do cartão-resposta:
- Existem exatamente ${questionCount} questões alinhadas em colunas horizontais (separados de 1 a ${questionCount}).
- Em cada coluna de questão, existem 5 círculos de opções posicionados verticalmente de cima para baixo: A, B, C, D e E.
- O estudante marca pintando preenchendo o círculo completamente por dentro.
- Identifique a alternativa claramente selecionada por question número.

Para cada item de 1 a ${questionCount}, preencha na saída estruturada se ele marcou 'A', 'B', 'C', 'D' ou 'E'.
Se a questão não foi preenchida ou se houver dúvida/dupla marcação, marque como 'BLANK'.

Mantenha uma análise confiável mesmo se o cartão estiver rotacionado ou com sombras. Utilize os pontos alinhadores pretos redondos posicionados nos cantos para se orientar tridimensionalmente e normalizar a visualização.`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          },
          {
            text: prompt,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                description: "Lista de questões detectadas com suas alternativas marcadas.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    number: {
                      type: Type.INTEGER,
                      description: "O número da questão de 1 a 20+.",
                    },
                    selected: {
                      type: Type.STRING,
                      description: "A letra marcada: 'A', 'B', 'C', 'D', 'E' ou 'BLANK' se não houver resposta ou se estiver apagada.",
                    },
                    confidence: {
                      type: Type.NUMBER,
                      description: "Grau de certeza do preenchimento da marcação (de 0.0 a 1.0).",
                    },
                  },
                  required: ["number", "selected"],
                },
              },
              confidenceOverall: {
                type: Type.NUMBER,
                description: "Grau de confiança de leitura geral para todo o cartão (de 0.0 a 1.0).",
              },
            },
            required: ["questions"],
          },
        },
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response received from the vision AI reader.");
      }

      const result = JSON.parse(responseText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("OMR Scanning Error:", error);
      res.status(500).json({
        error: "Ocorreu um erro ao processar o cartão-resposta via IA.",
        details: error.message || error,
      });
    }
  });

  // 3. Vite development server check or index.html serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bound to port 3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Running on http://0.0.0.0:${PORT} under ${process.env.NODE_ENV || "development"} mode.`);
  });
}

startServer();
