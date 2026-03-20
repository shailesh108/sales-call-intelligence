import OpenAI, { toFile } from "openai";

/**
 * Transcribe from raw bytes (avoids re-reading a consumed FormData File after upload).
 */
export async function transcribeAudio(
  arrayBuffer: ArrayBuffer,
  fileName: string,
  mimeType: string
): Promise<string> {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const file = await toFile(Buffer.from(arrayBuffer), fileName, {
    type: mimeType || "application/octet-stream",
  });
  const transcription = await openai.audio.transcriptions.create({
    file,
    model: "whisper-1",
    response_format: "text",
  });
  return transcription as unknown as string;
}
