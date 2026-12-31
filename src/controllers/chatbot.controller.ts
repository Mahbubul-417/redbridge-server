
import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";

export const chatWithGemini = async (req: Request, res: Response) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured",
      });
    }

    const { message } = req.body as { message?: unknown };

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message",
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message.trim(),
      config: {
        systemInstruction: `
          You are RedBridge's blood donation assistant.

          Answer questions about:
          - Blood donation eligibility
          - Preparation before donating blood
          - The blood donation process
          - Aftercare following donation

          Use simple, friendly and understandable language.
          Keep answers relevant to blood donation.
          Never diagnose medical conditions or give personalized
          medical clearance.
          For personal medical questions, advise users to consult
          a qualified healthcare professional.
          Do not claim someone is eligible to donate without
          professional screening.
        `,
      },
    });

    return res.status(200).json({
      success: true,
      reply: response.text || "Sorry, I couldn't generate a response.",
    });
  } catch (error) {
    console.error("Chatbot error:", error);

    return res.status(500).json({
      success: false,
      message: "The chatbot is temporarily unavailable.",
    });
  }
};
