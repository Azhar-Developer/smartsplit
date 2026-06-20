import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || '' 
});

export const geminiModel = "gemini-3-flash-preview";

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export async function askAssistant(prompt: string, history: ChatMessage[] = []) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  // System context to make the AI act like a financial assistant
  const systemInstruction = `
    You are SplitSmart AI, an intelligent financial assistant for a group expense sharing app.
    Your tone is professional, helpful, and insight-driven.
    Always prioritize simplicity in settlements and look for ways users can save money.
    
    Current User Data (Context):
    - Name: Alex
    - Active Groups: Roommates (Balance: $2,450), Europe Trip (Balance: $12,840), Family Plan (Balance: $145)
    - Total Owed to You: $1,240.00
    - Total You Owe: $320.00
    - Recent Unusual Spending: Eating out is up 15%.
    
    When answering questions, refer to these specific groups or balances if relevant.
  `;

  try {
    const response = await ai.models.generateContent({
      model: geminiModel,
      contents: [
        ...history.map(msg => ({ 
          role: msg.role, 
          parts: [{ text: msg.text }] 
        })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    return response.text || "I'm sorry, I couldn't process that request.";
  } catch (error) {
    console.error("Gemini Assistant Error:", error);
    return "The AI assistant is currently unavailable. Please check your connection or try again later.";
  }
}
