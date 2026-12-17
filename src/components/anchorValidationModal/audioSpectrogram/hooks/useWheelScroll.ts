import { useEffect, useMemo } from 'react';
import { TIME_AXIS_INTERVAL_SECONDS } from '../consts/audioSpectrogram.consts';
import type { WheelScrollProps } from '../types/audioSpectrogram.types';
import { onSpectrogramWheel } from '../utils/spectrogramActions';
import { useMassiviAppStore } from '../../../../store/useStore';
import { clampScroll } from '../utils/clampScroll';
import { getScrolledYAxisView, isSameYAxisView } from '../utils/yAxisView';

export const useWheelScroll = ({
  spectrogramContainerRef,
  waveSurferInstanceRef,
  spectrogramPlotType,
  isReadyAudio,
  frequencyView,
  maxScrollFrequencyHz,
  applyYAxisView,
}: WheelScrollProps) => {
  const audioDuration = useMassiviAppStore((state) => state.anchorValidationSection.spectrogramAudioDuration[spectrogramPlotType])
  const setSpectrogramWindow = useMassiviAppStore((state) => state.anchorValidationSection.setSpectrogramWindow)

  const getScrollDirection = useMemo(
    () => (deltaY: number)=> (deltaY < 0 ? 1 : -1), [],
  );

  useEffect(() => {
    const container = spectrogramContainerRef.current;
    if (!isReadyAudio || !container) return;
    
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      const scrollDirection = getScrollDirection(event.deltaY)
      if (event.ctrlKey) {
        const nextFrequencyView = getScrolledYAxisView(frequencyView, scrollDirection, maxScrollFrequencyHz);
        if (!isSameYAxisView(nextFrequencyView, frequencyView)) applyYAxisView(nextFrequencyView);
        return;
      }

      const waveSurfer = waveSurferInstanceRef.current;
      if (!waveSurfer) return;

      const containerWidth = container.clientWidth;
      const minPxPerSec = waveSurfer.options.minPxPerSec;
      const visibleDuration = containerWidth / minPxPerSec;
      const maxScrollTime = Math.max(0, audioDuration - visibleDuration);
      const currentScrollTime = waveSurfer.getScroll() / minPxPerSec;
      const nextScrollTime = clampScroll(currentScrollTime + scrollDirection * TIME_AXIS_INTERVAL_SECONDS, maxScrollTime);

      waveSurfer.setScrollTime(nextScrollTime);
      setSpectrogramWindow(spectrogramPlotType, {
        currentStartTime: nextScrollTime,
        currentEndTime: nextScrollTime + visibleDuration
      })
    };

    return onSpectrogramWheel(spectrogramContainerRef, handleWheel)
  }, [audioDuration, spectrogramContainerRef, isReadyAudio, waveSurferInstanceRef, getScrollDirection, setSpectrogramWindow, spectrogramPlotType, frequencyView, maxScrollFrequencyHz, applyYAxisView]);
};
