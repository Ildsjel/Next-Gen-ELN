import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateProtocol(description: string) {
  const prompt = `
You are the AI core of a Scientific Operating System (SciOS).
Your task is to take a natural language description of an experiment and generate a GxP-compliant experiment protocol.

Experiment Description:
"${description}"

Please generate a structured protocol in Markdown format. Include the following sections:
1. Title
2. Objective
3. Referenced SOPs (invent some plausible standard operating procedures like SOP-LAB-001)
4. Required Equipment & Reagents
5. Step-by-Step Procedure
6. Expected Outcomes & Acceptance Criteria

Ensure the tone is highly professional, precise, and suitable for a regulated pharmaceutical or biotech environment.
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "Error: No text generated.";
  } catch (error) {
    console.error("Error generating protocol:", error);
    throw error;
  }
}

export async function detectDeviations(sensorData: any[], protocolContext: string) {
  const prompt = `
You are the AI core of a Scientific Operating System (SciOS) monitoring an ongoing experiment.
Analyze the following real-time sensor data against the protocol context to detect any deviations.

Protocol Context:
${protocolContext}

Sensor Data:
${JSON.stringify(sensorData, null, 2)}

Return a JSON object with a "deviations" array. Each deviation should have:
- "parameter": the name of the parameter
- "severity": "warning" or "critical"
- "message": description of the deviation
- "rootCause": suggested root cause

If no deviations, return an empty array.
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deviations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  parameter: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  message: { type: Type.STRING },
                  rootCause: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error detecting deviations:", error);
    return { deviations: [] };
  }
}
