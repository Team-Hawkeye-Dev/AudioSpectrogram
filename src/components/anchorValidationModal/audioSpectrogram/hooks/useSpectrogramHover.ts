import { useCallback, useState, type PointerEvent } from 'react';
import { CONTAINER_CENTER_RATIO, TIME_AXIS_HEIGHT_PX } from '../consts/audioSpectrogram.consts';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type {
  AudioSpectrogramHoverControls,
  HoverPoint,
} from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { getMeasurePointFroPmPx, type MeasureAreaScale } from '../../../../core/components/spectrogram/audioSpectrogramViewer/components/measureSelection/MeasureSelection';

interface UseSpectrogramHoverProps extends SpectrogramInteractionContext {
  maxFrequencyHz: number;
}

const clamp = (value: number, min: number, max: number): number => 
  Math.min(Math.max(value, min), max);

export const useSpectrogramHover = ({
  waveSurferInstanceRef,
  isReadyAudio,
  maxFrequencyHz,
}: UseSpectrogramHoverProps): AudioSpectrogramHoverControls => {
  const [hoverPoint, setHoverPoint] = useState<HoverPoint | null>(null);

  const onHoverMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isReadyAudio || !waveSurfer) return;

    const plot = event.currentTarget;
    const plotRect = plot.getBoundingClientRect();
    const spectrogramHeightPx = plot.clientHeight - TIME_AXIS_HEIGHT_PX;
    const pointerXxPx = clamp(event.clientX - plotRect.left, 0, plot.clientWidth);
    const pointerYPx =  clamp(event.clientY - plotRect.top, 0, spectrogramHeightPx);

    const scale: MeasureAreaScale = {
      pxPerSecond: waveSurfer.options.minPxPerSec ?? 0,
      pxPerHz: spectrogramHeightPx / maxFrequencyHz,
    }

    const { timeSeconds, frequencyHz } = getMeasurePointFroPmPx(
      waveSurfer.getScroll() + pointerXxPx,
      spectrogramHeightPx - pointerYPx,
      scale,
    )

    setHoverPoint({
      xPx: pointerXxPx,
      yPx: pointerYPx,
      timeSeconds,
      frequencyHz,
    })

    
  }, [isReadyAudio, maxFrequencyHz, waveSurferInstanceRef]);

  const onHoverLeave = useCallback(() => setHoverPoint(null), []);

  return { hoverPoint, onHoverMove, onHoverLeave };
};
