import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import { getSpectrogramHeightPx } from '../utils/spectrogramHeight';
import { setWaveSurferScrollCallback, setWaveSurferZoomCallback } from '../utils/spectrogramActions';
import type { SpectrogramInteractionContext } from '../types/audioSpectrogram.types';
import type {
  AudioSpectrogramHoverControls,
  HoverPoint,
} from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { HOVER_TOOLTIP_OFFSET_PX } from '../../../../core/components/spectrogram/audioSpectrogramViewer/consts';
import { getMeasurePointFromPx, getPointerPx, type MeasureAreaScale, type PointerPx } from '../../../../core/components/spectrogram/audioSpectrogramViewer/components/measureSelection/MeasureSelection';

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
  spectrogramContainerRef,
  waveSurferInstanceRef,
  isReadyAudio,
  maxFrequencyHz,
  leadInSeconds,
}: UseSpectrogramHoverProps): AudioSpectrogramHoverControls => {
  const [pointerPx, setPointerPx] = useState<PointerPx | null>(null);

  // The view moved under the pointer, so the time and frequency under it are no longer valid
  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isReadyAudio || !waveSurfer) return;

    const clearPointer = () => setPointerPx(null);
    const unsubscribeScroll = setWaveSurferScrollCallback(waveSurfer, clearPointer);
    const unsubscribeZoom = setWaveSurferZoomCallback(waveSurfer, clearPointer);
    return () => {
      unsubscribeScroll();
      unsubscribeZoom();
    };
  }, [isReadyAudio, waveSurferInstanceRef]);

  const getHoverPoint = (): HoverPoint | null => {
    const waveSurfer = waveSurferInstanceRef.current;
    const plot = spectrogramContainerRef.current;
    if (!pointerPx || !waveSurfer || !plot) return null;

    const { xPx, yPx } = pointerPx;
    const plotWidthPx = plot.clientWidth;
    const spectrogramHeightPx = getSpectrogramHeightPx(plot);
    const isOutsideSpectrogram = xPx < 0 || xPx > plotWidthPx || yPx < 0 || yPx > spectrogramHeightPx;

    const scrolledXPx = waveSurfer.getScroll() + xPx;
    const heightFromBottomPx = spectrogramHeightPx - yPx;
    const pxPerSecond = waveSurfer.options.minPxPerSec;
    const pxPerHz = spectrogramHeightPx / maxFrequencyHz;
    const scale: MeasureAreaScale = { pxPerSecond, pxPerHz };

    const { timeSeconds, frequencyHz } = getMeasurePointFromPx(scrolledXPx, heightFromBottomPx, scale);

    const isBeforeRecording = timeSeconds < leadInSeconds;
    if (isOutsideSpectrogram || isBeforeRecording) return null;

    const tooltipShiftX = getTooltipShift(xPx, plotWidthPx);
    const tooltipShiftY = getTooltipShift(yPx, spectrogramHeightPx);

    return { xPx, yPx, timeSeconds, frequencyHz, tooltipShiftX, tooltipShiftY };
  };

  const onHoverMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (!isReadyAudio) return;
    setPointerPx(getPointerPx(event));
  }, [isReadyAudio]);

  const onHoverLeave = useCallback(() => setPointerPx(null), []);

  return { hoverPoint: getHoverPoint(), onHoverMove, onHoverLeave };
};
