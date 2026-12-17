/** Gateway for server-synthesized audio/media endpoints. */
export async function fetchStoryVoiceoverBlob(regenerate = false): Promise<Blob> {
  const res = await fetch(`/api/story/voiceover${regenerate ? '?regenerate=1' : ''}`);
  if (!res.ok) {
    let errText = 'Could not generate Hindi voiceover right now.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) errText = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(errText);
  }
  return res.blob();
}
