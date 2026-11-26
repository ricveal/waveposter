export const DECODE_ERROR = 'No se puede leer este archivo de audio'

/** Decode an audio file in the browser (Web Audio); the file never leaves it. */
export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const context = new AudioContext()
  try {
    return await context.decodeAudioData(await file.arrayBuffer())
  } catch {
    throw new Error(DECODE_ERROR)
  } finally {
    void context.close()
  }
}

export function channelsOf(buffer: AudioBuffer): Float32Array[] {
  return Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i))
}
