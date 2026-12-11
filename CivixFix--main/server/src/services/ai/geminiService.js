import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.genAI = this.apiKey ? new GoogleGenerativeAI(this.apiKey) : null;
  }

  isAvailable() {
    return Boolean(this.apiKey && this.genAI);
  }

  /**
   * Sends prompt & system instructions to Gemini AI safely.
   * Forces JSON response format.
   */
  async generateAnalysis({ systemInstruction, complaintData }) {
    if (!this.isAvailable()) {
      throw new Error('Gemini API key is not configured in server environment.');
    }

    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      });

      // Construct prompt injection safe structured prompt
      const prompt = `
${systemInstruction}

[START UNTRUSTED DATA TO ANALYZE]
Title: ${complaintData.title || ''}
Description: ${complaintData.description || ''}
Category Provided By User: ${complaintData.category || ''}
Location Address: ${complaintData.location?.address || ''}
[END UNTRUSTED DATA TO ANALYZE]
`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const rawText = response.text().trim();

      // Clean up possible markdown code blocks
      const cleanJson = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      return JSON.parse(cleanJson);
    } catch (error) {
      console.error('[Gemini Service Error]', error.message);
      throw new Error(`Gemini API execution failed: ${error.message}`);
    }
  }
}

export const geminiService = new GeminiService();
