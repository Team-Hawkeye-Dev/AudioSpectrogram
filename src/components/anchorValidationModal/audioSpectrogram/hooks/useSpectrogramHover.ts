import { useCallback, useState, type PointerEvent } from 'react';
import { CONTAINER_CENTER_RATIO, TIME_AXIS_HEIGHT_PX } from '../consts/audioSpectrogram.consts';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type {
  AudioSpectrogramHoverControls,
  HoverPoint,
} from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';

interface UseSpectrogramHoverProps extends Omit<SpectrogramInteractionContext, 'spectrogramPlotType'> {
  maxFrequencyHz: number;
}

export const useSpectrogramHover = ({
  spectrogramContainerRef,
  waveSurferInstanceRef,
  isReadyAudio,
  maxFrequencyHz,
}: UseSpectrogramHoverProps): AudioSpectrogramHoverControls => {
  const [hoverPoint, setHoverPoint] = useState<HoverPoint | null>(null);

  const onHoverLeave = useCallback(() => setHoverPoint(null), []);

  const onHoverMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const container = spectrogramContainerRef.current;
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isReadyAudio || !container || !waveSurfer) {
      setHoverPoint(null);
      return;
    }

    const rect = container.getBoundingClientRect();
    const xPx = event.clientX - rect.left;
    const yPx = event.clientY - rect.top;
    const spectrogramHeightPx = container.clientHeight - TIME_AXIS_HEIGHT_PX;

    const timeSeconds = (waveSurfer.getScroll() + xPx) / waveSurfer.options.minPxPerSec;
    const isOutsideSpectrogram =
      xPx < 0 || yPx < 0 || yPx > spectrogramHeightPx || spectrogramHeightPx <= 0 || timeSeconds > waveSurfer.getDuration();
    if (isOutsideSpectrogram) {
      setHoverPoint(null);
      return;
    }

    const frequencyHz = maxFrequencyHz * (1 - yPx / spectrogramHeightPx);

    setHoverPoint({
      xPx,
      yPx,
      timeSeconds,
      frequencyHz,
      isRightHalf: xPx > container.clientWidth * CONTAINER_CENTER_RATIO,
      isBottomHalf: yPx > spectrogramHeightPx * CONTAINER_CENTER_RATIO,
    });
  }, [spectrogramContainerRef, waveSurferInstanceRef, isReadyAudio, maxFrequencyHz]);

  return { hoverPoint, onHoverMove, onHoverLeave };
};
