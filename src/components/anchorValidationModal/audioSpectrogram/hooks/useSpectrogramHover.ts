import { useCallback, useState, type PointerEvent } from 'react';
import { getSpectrogramHeightPx } from '../utils/spectrogramHeight';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type {
  AudioSpectrogramHoverControls,
  HoverPoint,
} from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { HOVER_TOOLTIP_OFFSET_PX } from '../../../../core/components/spectrogram/audioSpectrogramViewer/consts';
import { getMeasurePointFromPx, type MeasureAreaScale } from '../../../../core/components/spectrogram/audioSpectrogramViewer/components/measureSelection/MeasureSelection';

interface UseSpectrogramHoverProps extends SpectrogramInteractionContext {
  maxFrequencyHz: number;
  leadInSeconds: number;
}

// Past the middle of the plot the tooltip goes to the other side of the pointer, so it is never cut off
const getTooltipShift = (pointerPx: number, plotSizePx: number) => {
  const isPastMiddle = pointerPx > plotSizePx / 2;
  return isPastMiddle ? `calc(-100% - ${HOVER_TOOLTIP_OFFSET_PX}px)` : `${HOVER_TOOLTIP_OFFSET_PX}px`;
};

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
    const plotWidthPx = plot.clientWidth;
    const spectrogramHeightPx = getSpectrogramHeightPx(plot);

    const pointerXPx = event.clientX - plotRect.left;
    const pointerYPx = event.clientY - plotRect.top;
    const isOutsideSpectrogram = pointerXPx < 0 || pointerXPx > plotWidthPx || pointerYPx < 0 || pointerYPx > spectrogramHeightPx;

    const scrolledXPx = waveSurfer.getScroll() + pointerXPx;
    const heightFromBottomPx = spectrogramHeightPx - pointerYPx;

    const scale: MeasureAreaScale = {
      pxPerSecond: waveSurfer.options.minPxPerSec,
      pxPerHz: spectrogramHeightPx / maxFrequencyHz,
    };

    const { timeSeconds, frequencyHz } = getMeasurePointFromPx(scrolledXPx, heightFromBottomPx, scale);

    const isBeforeRecording = timeSeconds < leadInSeconds;
    if (isOutsideSpectrogram || isBeforeRecording) {
      setHoverPoint(null);
      return;
    }

    const tooltipShiftX = getTooltipShift(pointerXPx, plotWidthPx);
    const tooltipShiftY = getTooltipShift(pointerYPx, spectrogramHeightPx);

    setHoverPoint({
      xPx: pointerXPx,
      yPx: pointerYPx,
      timeSeconds,
      frequencyHz,
      tooltipShiftX,
      tooltipShiftY,
    });
  }, [isReadyAudio, maxFrequencyHz, leadInSeconds, waveSurferInstanceRef]);

  const onHoverLeave = useCallback(() => setHoverPoint(null), []);

  return { hoverPoint, onHoverMove, onHoverLeave };
};
