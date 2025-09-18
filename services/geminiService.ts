
import { GoogleGenAI, Modality } from "@google/genai";
import { GEMINI_MODEL } from '../constants';
import type { Asset } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const callGemini = async (parts: any[]): Promise<Asset | null> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: { parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return {
          id: `asset_${Date.now()}`,
          base64: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
        };
      }
    }
    return null;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to generate asset. Please check the console for details.");
  }
};


export const generateAsset = async (prompt: string): Promise<Asset | null> => {
  const parts = [{ text: prompt }];
  return callGemini(parts);
};

export const generateWithPose = async (
    prompt: string, 
    posePngBase64: string,
    referenceAsset?: Asset | null
): Promise<Asset | null> => {
    const parts: any[] = [
        { text: prompt },
        {
            inlineData: {
                data: posePngBase64,
                mimeType: 'image/png'
            }
        }
    ];

    if (referenceAsset) {
        parts.push({
            inlineData: {
                data: referenceAsset.base64,
                mimeType: referenceAsset.mimeType,
            }
        });
    }
    
    return callGemini(parts);
};


export const editAsset = async (
  prompt: string,
  baseAsset: Asset
): Promise<Asset | null> => {
  const parts = [
    { text: prompt },
    {
      inlineData: {
        data: baseAsset.base64,
        mimeType: baseAsset.mimeType,
      },
    },
  ];
  return callGemini(parts);
};

export const mergeAssets = async (
    prompt: string,
    asset1: Asset,
    asset2: Asset
): Promise<Asset | null> => {
    const parts = [
        { text: prompt },
        { inlineData: { data: asset1.base64, mimeType: asset1.mimeType } },
        { inlineData: { data: asset2.base64, mimeType: asset2.mimeType } },
    ];
    return callGemini(parts);
};

const fileToPngBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth;
                canvas.height = img.naturalHeight;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context.'));
                }
                ctx.drawImage(img, 0, 0);
                const pngDataUrl = canvas.toDataURL('image/png');
                const pngBase64 = pngDataUrl.split(',')[1];
                resolve(pngBase64);
            };
            img.onerror = (err) => {
                console.error("Image loading error:", err);
                reject(new Error('Failed to load image file for conversion. It might be corrupt or an unsupported format.'));
            };
            img.src = reader.result as string;
        };
        reader.onerror = error => reject(error);
    });
};


export const uploadAndConvertImage = async (file: File): Promise<Asset> => {
    const base64 = await fileToPngBase64(file);
    return {
        id: `asset_${Date.now()}`,
        base64,
        mimeType: 'image/png' // Always return PNG
    };
};
