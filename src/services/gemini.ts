import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function performOCR(base64Image: string) {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: "请识别图片中的题目内容。提取题目文本、选项（如有）、用户回答（如有）、标准答案（如有）。请以清晰的结构返回。" },
          { inlineData: { data: base64Image.split(',')[1], mimeType: "image/png" } }
        ]
      }
    ]
  });
  return response.text;
}

export async function extractKnowledgePoint(questionText: string) {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `根据以下题目内容，判断其核心知识点（如“一元二次方程根的判别式”、“现在完成时态”等）。只需返回知识点名称：\n\n${questionText}`,
  });
  return response.text.trim();
}

export async function generateAnalogousQuestions(knowledgePoint: string, originalQuestion: string) {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `基于知识点“${knowledgePoint}”和原题“${originalQuestion}”，生成3道相似的举一反三题目。
    要求：
    1. 覆盖同一知识点的不同角度或变换式。
    2. 难度与原题相当。
    3. 每道题附带正确答案和易错点解析（例如“本题常见错误是忘记讨论二次项系数为0的情况”）。
    请以JSON格式返回，格式如下：
    [
      { "question": "题目内容", "answer": "正确答案", "analysis": "易错点解析" },
      ...
    ]`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            answer: { type: Type.STRING },
            analysis: { type: Type.STRING }
          },
          required: ["question", "answer", "analysis"]
        }
      }
    }
  });
  
  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse AI response:", response.text);
    return [];
  }
}
