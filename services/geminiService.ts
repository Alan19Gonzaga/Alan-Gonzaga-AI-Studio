import { GoogleGenAI, Content, Part } from "@google/genai";
import { Message } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

// Helper to convert internal Message type to Gemini API Content format
const formatHistory = (messages: Message[]): Content[] => {
  return messages.map((msg) => ({
    role: msg.role,
    parts: [{ text: msg.text } as Part],
  }));
};

export const sendMessageToGemini = async (
  currentHistory: Message[],
  newMessage: string,
  apiKey: string
): Promise<string> => {
  if (!apiKey) {
    throw new Error("Chave de API não encontrada.");
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    
    // We use gemini-2.5-flash for fast, responsive chat interactions
    const model = 'gemini-2.5-flash';

    const chat = ai.chats.create({
      model: model,
      history: formatHistory(currentHistory),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7, // Slightly creative but focused
      },
    });

    const result = await chat.sendMessage({ message: newMessage });
    return result.text || "Desculpe, tive um problema ao processar sua resposta. Podemos tentar de novo?";
  } catch (error) {
    console.error("Erro ao comunicar com Gemini:", error);
    throw error;
  }
};
