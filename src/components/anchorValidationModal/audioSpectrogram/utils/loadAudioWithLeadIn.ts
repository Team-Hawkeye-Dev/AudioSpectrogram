import type WaveSurfer from 'wavesurfer.js';
import { padAudioStart } from './padAudioStart';

export const loadAudioWithLeadIn = async (
  waveSurfer: WaveSurfer,
  audioUrl: string,
  leadInSeconds: number,
  abortSignal: AbortSignal,
) => {
  if (leadInSeconds <= 0) return waveSurfer.load(audioUrl);

  const paddedAudio = await padAudioStart(audioUrl, leadInSeconds);
  if (abortSignal.aborted) return;
  return waveSurfer.loadBlob(paddedAudio);
};
