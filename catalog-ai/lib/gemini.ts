import { GoogleGenerativeAI } from '@google/generative-ai';

if (!process.env.GOOGLE_API_KEY) {
  console.warn(
    'Google API key is not set. Skipping Google Generative AI configuration.'
  );
}

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || '');

export const generativeModel = genAI.getGenerativeModel({
  model: 'gemini-1.5-flash',
});

export const imageGenerativeModel = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash-image-preview',
});
