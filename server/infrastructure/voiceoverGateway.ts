import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import { CACHE_DIR, CACHE_WAV_PATH } from '../config/constants.ts';
import { TODDLER_HINDI_STORY_SCRIPT, VOICEOVER_STYLE } from '../domain/storyScript.ts';

let ttsAiClient: GoogleGenAI | null = null;
let cachedWavBuffer: Buffer | null = null;
let inflightGeneration: Promise<Buffer> | null = null;

function getTtsClient(): GoogleGenAI {
  if (!ttsAiClient) {
    ttsAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return ttsAiClient;
}

async function generateToddlerHindiVoiceover(): Promise<Buffer> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await getTtsClient().models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: TODDLER_HINDI_STORY_SCRIPT,
                speechMetadata: {
                  style: VOICEOVER_STYLE,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Zephyr',
              },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data;

      if (!base64Audio) {
        throw new Error('Voiceover model returned no audio data.');
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      cachedWavBuffer = wavBuffer;
      try {
        fs.mkdirSync(CACHE_DIR, { recursive: true });
        fs.writeFileSync(CACHE_WAV_PATH, wavBuffer);
      } catch {
        // Disk cache write is optional; in-memory cache still holds the audio
      }
      return wavBuffer;
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Failed to generate Hindi voiceover.');
}

export async function getVoiceoverBuffer(forceRegenerate: boolean): Promise<Buffer> {
  if (!forceRegenerate) {
    if (cachedWavBuffer) return cachedWavBuffer;
    if (fs.existsSync(CACHE_WAV_PATH)) {
      const fromDisk = fs.readFileSync(CACHE_WAV_PATH);
      if (fromDisk.length > 44) {
        cachedWavBuffer = fromDisk;
        return fromDisk;
      }
    }
  }

  if (!inflightGeneration || forceRegenerate) {
    inflightGeneration = generateToddlerHindiVoiceover().finally(() => {
      inflightGeneration = null;
    });
  }
  return inflightGeneration;
}
