import { GoogleGenerativeAI } from '@google/generative-ai';
import { CATEGORIES, SEVERITIES, PRIORITIES } from '../constants/roles.js';
import { Department } from '../models/Department.js';

let genAI = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
}

export const analyzeComplaintWithAI = async ({ textDescription, imageBuffer, imageMimeType }) => {
  try {
    if (genAI && imageBuffer) {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

      const prompt = `
You are an expert Civic Infrastructure Inspection AI. Analyze this image and text description of a public civic problem.
Return ONLY a raw JSON object (with NO markdown formatting or backticks) containing:
{
  "category": "POTHOLE" | "GARBAGE" | "STREETLIGHT" | "WATER_LEAKAGE" | "DRAINAGE" | "OTHER",
  "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
  "priority": "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  "departmentCode": "ROADS" | "SAN" | "ELEC" | "WATER" | "DRAIN" | "GEN",
  "summary": "Concise 2-sentence summary of the visual hazard and urgency.",
  "confidenceScore": number between 0.80 and 0.99
}

Description provided: "${textDescription || 'Visual issue reported by citizen'}"
`;

      const imagePart = {
        inlineData: {
          data: imageBuffer.toString('base64'),
          mimeType: imageMimeType || 'image/jpeg'
        }
      };

      const result = await model.generateContent([prompt, imagePart]);
      const responseText = result.response.text().trim().replace(/```json|```/g, '');
      const parsed = JSON.parse(responseText);

      // Find matching department ID by code or default
      const dept = await Department.findOne({ code: parsed.departmentCode });

      return {
        analyzed: true,
        detectedCategory: parsed.category || CATEGORIES.OTHER,
        estimatedSeverity: parsed.severity || SEVERITIES.MEDIUM,
        suggestedPriority: parsed.priority || PRIORITIES.MEDIUM,
        departmentId: dept ? dept._id : null,
        summary: parsed.summary || 'Civic issue verified and processed by Gemini AI.',
        confidenceScore: parsed.confidenceScore || 0.92
      };
    }
  } catch (error) {
    console.warn('[Gemini AI Service Warning] AI API call failed or unconfigured, running rule-based fallback algorithm.');
    console.warn(`[Gemini AI Error Details] ${error.message}`);
  }

  // Smart Rule-based Fallback AI Engine
  return fallbackRuleBasedAnalysis(textDescription);
};

const fallbackRuleBasedAnalysis = async (description = '') => {
  const text = description.toLowerCase();

  let category = CATEGORIES.OTHER;
  let severity = SEVERITIES.MEDIUM;
  let priority = PRIORITIES.MEDIUM;
  let deptCode = 'GEN';

  if (text.includes('pothole') || text.includes('road') || text.includes('asphalt') || text.includes('crack')) {
    category = CATEGORIES.POTHOLE;
    deptCode = 'ROADS';
    severity = text.includes('deep') || text.includes('accident') ? SEVERITIES.HIGH : SEVERITIES.MEDIUM;
    priority = severity === SEVERITIES.HIGH ? PRIORITIES.URGENT : PRIORITIES.HIGH;
  } else if (text.includes('garbage') || text.includes('trash') || text.includes('waste') || text.includes('dump')) {
    category = CATEGORIES.GARBAGE;
    deptCode = 'SAN';
    severity = text.includes('stink') || text.includes('toxic') ? SEVERITIES.HIGH : SEVERITIES.MEDIUM;
    priority = PRIORITIES.MEDIUM;
  } else if (text.includes('light') || text.includes('pole') || text.includes('dark') || text.includes('bulb') || text.includes('electricity')) {
    category = CATEGORIES.STREETLIGHT;
    deptCode = 'ELEC';
    severity = SEVERITIES.LOW;
    priority = PRIORITIES.MEDIUM;
  } else if (text.includes('water') || text.includes('leak') || text.includes('pipe') || text.includes('burst')) {
    category = CATEGORIES.WATER_LEAKAGE;
    deptCode = 'WATER';
    severity = text.includes('burst') || text.includes('flood') ? SEVERITIES.CRITICAL : SEVERITIES.HIGH;
    priority = PRIORITIES.URGENT;
  } else if (text.includes('drain') || text.includes('sewage') || text.includes('overflow') || text.includes('clog')) {
    category = CATEGORIES.DRAINAGE;
    deptCode = 'DRAIN';
    severity = SEVERITIES.HIGH;
    priority = PRIORITIES.HIGH;
  }

  const dept = await Department.findOne({ code: deptCode });

  return {
    analyzed: true,
    detectedCategory: category,
    estimatedSeverity: severity,
    suggestedPriority: priority,
    departmentId: dept ? dept._id : null,
    summary: `Automated smart inspection identified a ${category.toLowerCase().replace('_', ' ')} problem requiring ${deptCode} department dispatch.`,
    confidenceScore: 0.88
  };
};
