import { useCallback, useState, type PointerEvent } from 'react';
import { getSpectrogramHeightPx } from '../utils/spectrogramHeight';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type {
  AudioSpectrogramHoverControls,
  HoverPoint,
} from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { getMeasurePointFromPx, type MeasureAreaScale } from '../../../../core/components/spectrogram/audioSpectrogramViewer/components/measureSelection/MeasureSelection';

interface UseSpectrogramHoverProps extends SpectrogramInteractionContext {
  maxFrequencyHz: number;
  leadInSeconds: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

export const useSpectrogramHover = ({
  waveSurferInstanceRef,
  isReadyAudio,
  maxFrequencyHz,
  leadInSeconds,
}: UseSpectrogramHoverProps): AudioSpectrogramHoverControls => {
  const [hoverPoint, setHoverPoint] = useState<HoverPoint | null>(null);

  const onHoverMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isReadyAudio || !waveSurfer) return;

    const plot = event.currentTarget;
    const plotRect = plot.getBoundingClientRect();
    const spectrogramHeightPx = getSpectrogramHeightPx(plot);

    const pointerXPx = clamp(event.clientX - plotRect.left, 0, plot.clientWidth);
    const pointerYPx = clamp(event.clientY - plotRect.top, 0, spectrogramHeightPx);
    const scrolledXPx = waveSurfer.getScroll() + pointerXPx;
    const heightFromBottomPx = spectrogramHeightPx - pointerYPx;

    const scale: MeasureAreaScale = {
      pxPerSecond: waveSurfer.options.minPxPerSec,
      pxPerHz: spectrogramHeightPx / maxFrequencyHz,
    };

    const { timeSeconds, frequencyHz } = getMeasurePointFromPx(scrolledXPx, heightFromBottomPx, scale);

    const isBeforeRecording = timeSeconds < leadInSeconds;
    if (isBeforeRecording) {
      setHoverPoint(null);
      return;
    }

    setHoverPoint({
      xPx: pointerXPx,
      yPx: pointerYPx,
      timeSeconds,
      frequencyHz,
    });
  }, [isReadyAudio, maxFrequencyHz, leadInSeconds, waveSurferInstanceRef]);

  const onHoverLeave = useCallback(() => setHoverPoint(null), []);

  return { hoverPoint, onHoverMove, onHoverLeave };
};
