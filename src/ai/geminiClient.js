import { GoogleGenerativeAI } from "@google/generative-ai";

const STORAGE_KEY = "echo.geminiApiKey";

function getStoredKey() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

export function saveApiKey(key) {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.setItem(STORAGE_KEY, key.trim());
}

export function clearApiKey() {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function hasApiKey() {
  return !!getStoredKey();
}

function createClient() {
  const apiKey = getStoredKey();
  if (!apiKey) {
    const err = new Error("MISSING_API_KEY");
    err.code = "MISSING_API_KEY";
    throw err;
  }
  return new GoogleGenerativeAI(apiKey);
}

// Default to gemini-pro (widely available free-tier chat model).
// You can change this to another model ID if your key has access to it.
export function getJsonModel(modelName = "gemini-pro") {
  const genAI = createClient();
  return genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: "application/json",
    },
  });
}

export async function callJsonModel(promptText, options = {}) {
  const model = getJsonModel(options.modelName);
  const result = await model.generateContent(promptText);
  if (!result) {
    throw new Error("Failed to generate content from Gemini model");
  }
  const text = result.response.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    const error = new Error(
      "Failed to parse Gemini JSON response: " +
        err.message +
        "\nRaw response: " +
        text
    );
    error.cause = err;
    throw error;
  }
}
