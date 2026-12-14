import { skipToken, useQuery } from '@tanstack/react-query';
import type { SpectrogramType } from '../consts/audioSpectrogram.consts';
import { padAudioStart } from '../utils/padAudioStart';

export const useTimeShiftedAudioUrl = (
  spectrogramType: SpectrogramType,
  audioGuid: string | null,
  audioUrl: string | undefined,
  leadInSeconds: number | undefined,
): string | undefined => {
  const { data } = useQuery({
    queryKey: ['timeShiftedAudioUrl', spectrogramType, audioGuid, leadInSeconds],
    queryFn: audioUrl && leadInSeconds !== undefined
      ? () => (leadInSeconds > 0 ? padAudioStart(audioUrl, leadInSeconds) : audioUrl)
      : skipToken,
    staleTime: Infinity,
  });
  return data;
};
