
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeStudentRisk(studentData: any[]) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze the following student academic and attendance data. Identify the top 3 students at highest risk of failure or dropping out. 
    Risk factors: 
    - Attendance below 75%
    - Declining grades in last 3 assessments
    - Average grade below 40%
    
    Data: ${JSON.stringify(studentData)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            studentId: { type: Type.STRING },
            riskLevel: { type: Type.STRING, description: "LOW, MEDIUM, or HIGH" },
            riskScore: { type: Type.NUMBER, description: "0 to 100" },
            reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendation: { type: Type.STRING }
          },
          required: ["studentId", "riskLevel", "riskScore", "reasons"]
        }
      }
    }
  });

  return JSON.parse(response.text);
}

export async function suggestBellCurveGrades(scores: number[]) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Calculate a bell curve distribution for these raw scores: ${scores.join(', ')}. Provide a suggested mapping of score ranges to letter grades (A, B, C, D, F).`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          gradingScale: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                grade: { type: Type.STRING },
                minScore: { type: Type.NUMBER },
                maxScore: { type: Type.NUMBER },
                percentageExpected: { type: Type.NUMBER }
              }
            }
          },
          statistics: {
            type: Type.OBJECT,
            properties: {
              mean: { type: Type.NUMBER },
              standardDeviation: { type: Type.NUMBER }
            }
          }
        }
      }
    }
  });

  return JSON.parse(response.text);
}
