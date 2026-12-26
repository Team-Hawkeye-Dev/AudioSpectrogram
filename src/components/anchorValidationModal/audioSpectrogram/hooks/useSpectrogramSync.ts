import { useEffect, type RefObject } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { useSnackbar } from 'notistack';
import { setWaveSurferScrollCallback, setWaveSurferZoomCallback } from '../utils/spectrogramActions';
import { followSyncedXAxisView, getVisibleXAxisView } from '../utils/xAxisView';
import { followSyncedYAxisView } from '../utils/yAxisView';
import type { InitialView } from '../types/audioSpectrogram.types';
import type { AudioSpectrogramSyncControls, FrequencyView } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { useMassiviAppStore } from '../../../../store/useStore';

interface UseSpectrogramSyncProps {
  waveSurferInstanceRef: RefObject<WaveSurfer | null>;
  isReadyAudio: boolean;
  applyXZoomView: (view: InitialView) => void;
  resetZoom: () => void;
  maxFrequencyHz: number;
  frequencyView: FrequencyView;
  applyYAxisView: (view: FrequencyView) => void;
}

export const useSpectrogramSync = ({
  waveSurferInstanceRef,
  isReadyAudio,
  applyXZoomView,
  resetZoom,
  maxFrequencyHz,
  frequencyView,
  applyYAxisView,
}: UseSpectrogramSyncProps): AudioSpectrogramSyncControls => {
  const { enqueueSnackbar } = useSnackbar();
  const isSynced = useMassiviAppStore((state) => state.anchorValidationSection.isSpectrogramSyncEnabled);
  const setIsSynced = useMassiviAppStore((state) => state.anchorValidationSection.setIsSpectrogramSyncEnabled);
  const syncedXAxisView = useMassiviAppStore((state) => state.anchorValidationSection.syncedXAxisView);
  const setSyncedXAxisView = useMassiviAppStore((state) => state.anchorValidationSection.setSyncedXAxisView);
  const syncedYAxisView = useMassiviAppStore((state) => state.anchorValidationSection.syncedYAxisView);
  const setSyncedYAxisView = useMassiviAppStore((state) => state.anchorValidationSection.setSyncedYAxisView);
  const isSyncActive = isSynced && isReadyAudio;

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isSyncActive || !waveSurfer) return;

    let frame = 0;
    const shareVisibleXAxisView = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSyncedXAxisView(getVisibleXAxisView(waveSurfer)));
    }
    const unsubscribeScroll = setWaveSurferScrollCallback(waveSurfer, shareVisibleXAxisView);
    const unsubscribeZoom = setWaveSurferZoomCallback(waveSurfer, shareVisibleXAxisView);

    return () => {
      cancelAnimationFrame(frame)
      unsubscribeScroll();
      unsubscribeZoom();
    };
  }, [isSyncActive, waveSurferInstanceRef, setSyncedXAxisView]);

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    if (!isSyncActive || !waveSurfer || !syncedXAxisView) return;

    followSyncedXAxisView(waveSurfer, syncedXAxisView, applyXZoomView);
  }, [isSyncActive, syncedXAxisView, waveSurferInstanceRef, applyXZoomView]);

  useEffect(() => {
    if (!isSyncActive) return;
    followSyncedYAxisView(frequencyView, syncedYAxisView, maxFrequencyHz, applyYAxisView);
  }, [isSyncActive, frequencyView, syncedYAxisView, maxFrequencyHz, applyYAxisView]);

  const enableSync = () => {
    setIsSynced(true);
    resetZoom();
    const waveSurfer = waveSurferInstanceRef.current;
    if (waveSurfer) setSyncedXAxisView(getVisibleXAxisView(waveSurfer));
    setSyncedYAxisView(null);
    enqueueSnackbar({
      variant: 'info',
      message: 'Spectrograms are synced now',
      preventDuplicate: true
    });
  };

  const disableSync = () => {
    setIsSynced(false);
    enqueueSnackbar({
      variant: 'info',
      message: 'Spectrograms are no longer synced',
      preventDuplicate: true
    });
  };

  return { isSynced, toggleSync: isSynced ? disableSync : enableSync };
};
