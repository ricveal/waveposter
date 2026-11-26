/**
 * Reduce decoded audio to `buckets` loudness values between 0 and 1.
 *
 * Channels are mixed to mono (mean), each bucket keeps its loudest absolute
 * sample, and the result is scaled so the loudest bucket is 1. Silence stays
 * all zeros. With fewer samples than buckets, each bucket takes the nearest
 * sample, so the length is always `buckets`.
 */
export function computePeaks(channels: Float32Array[], buckets: number): number[] {
  const length = channels[0]?.length ?? 0
  const peaks = new Array<number>(buckets).fill(0)
  if (length === 0 || buckets <= 0) {
    return peaks
  }

  for (let b = 0; b < buckets; b++) {
    const start = Math.min(Math.floor((b * length) / buckets), length - 1)
    const end = Math.max(Math.floor(((b + 1) * length) / buckets), start + 1)
    peaks[b] = loudestMonoSample(channels, start, end)
  }

  const max = Math.max(...peaks)
  if (max === 0) {
    return peaks
  }
  return peaks.map((p) => p / max)
}

// Loudest |mean of channels| in [start, end)
function loudestMonoSample(channels: Float32Array[], start: number, end: number): number {
  let loudest = 0
  for (let i = start; i < end; i++) {
    let sum = 0
    for (const channel of channels) {
      sum += channel[i]
    }
    const value = Math.abs(sum / channels.length)
    if (value > loudest) {
      loudest = value
    }
  }
  return loudest
}
