import { useCallback, useEffect, useRef, useState } from 'react';
import { alpha, useTheme } from '@mui/material/styles';
import { useSnackbar } from 'notistack';
import type { Region } from 'wavesurfer.js/dist/plugins/regions.js';
import { DETECTION_BOUNDS_TOLERANCE_SECONDS, PICKING_LABEL_FIELD_SEPARATOR, PICKING_LABEL_LINE_SEPARATOR } from '../consts/audioSpectrogram.consts';
import type { SoundLabel, UseLabelRegionsProps } from '../types/audioSpectrogram.types';
import type { AudioSpectrogramDetectionControls } from '../../../../core/components/spectrogram/audioSpectrogramViewer/types';
import { setWaveSurferTimeUpdateCallback, scrollRegionIntoView, revealRegionShadeUpTo } from '../utils/spectrogramActions';

export const useLabelRegions = ({
  spectrogramContainerRef,
  waveSurferInstanceRef,
  regionsPluginRef,
  pickingLabelData,
  leadInSeconds,
  isReadyAudio,
}: UseLabelRegionsProps): AudioSpectrogramDetectionControls => {
  const theme = useTheme();
  const { enqueueSnackbar } = useSnackbar();
  const labelsRef = useRef<Region[]>([]);
  const playingDetectionShadeRef = useRef<Region | null>(null);
  // Set by playLabel until the player reports a time inside the detection, so stale time updates are ignored
  const isAwaitingSeekRef = useRef(false);
  const [currentDetectionIndex, setCurrentDetectionIndex] = useState<number>(-1);

  const clearPlayingDetectionShade = useCallback(() => {
    playingDetectionShadeRef.current?.remove();
    playingDetectionShadeRef.current = null;
    isAwaitingSeekRef.current = false;
  }, []);

  useEffect(() => {
    const waveSurfer = waveSurferInstanceRef.current;
    const regionsPlugin = regionsPluginRef.current;
    if (!isReadyAudio || !waveSurfer || !regionsPlugin || !pickingLabelData) return;

    labelsRef.current = pickingLabelData
      .trim()
      .split(PICKING_LABEL_LINE_SEPARATOR)
      .map((line): SoundLabel => {
        const [startTime, endTime] = line.split(PICKING_LABEL_FIELD_SEPARATOR).map(Number);
        return { startTime, endTime };
      })
      .sort((firstLabel, secondLabel) => firstLabel.startTime - secondLabel.startTime)
      .map(({ startTime, endTime }) =>
        regionsPlugin.addRegion({
          start: leadInSeconds + startTime,
          end: leadInSeconds + endTime,
          color: alpha(theme.palette.success.main, 0.3),
          drag: false,
          resize: false,
        }),
      );
    // Runs on every playback or seek step, so the shade stays aligned with the progress line
    const unsubscribeFromTimeUpdate = setWaveSurferTimeUpdateCallback(waveSurfer, (currentTime) => {
      const shade = playingDetectionShadeRef.current;
      if (!shade) return;

      if (isAwaitingSeekRef.current) {
        const isInsideDetection = currentTime >= shade.start && currentTime <= shade.end;
        if (!isInsideDetection) return;
        isAwaitingSeekRef.current = false;
      }

      const hasSeekedAway = Math.max(shade.start - currentTime, currentTime - shade.end) > DETECTION_BOUNDS_TOLERANCE_SECONDS;
      if (hasSeekedAway) {
        clearPlayingDetectionShade();
        return;
      }
      if (currentTime >= shade.end) {
        const detectionEnd = shade.end;
        clearPlayingDetectionShade();
        waveSurfer.pause();
        waveSurfer.setTime(detectionEnd);
        return;
      }
      revealRegionShadeUpTo(shade, currentTime);
    });

    return () => {
      unsubscribeFromTimeUpdate();
      clearPlayingDetectionShade();
      regionsPlugin.clearRegions();
      labelsRef.current = [];
      setCurrentDetectionIndex(-1);
    };
  }, [isReadyAudio, pickingLabelData, leadInSeconds, theme, clearPlayingDetectionShade, waveSurferInstanceRef, regionsPluginRef]);

  const playLabel = (label: Region) => {
    const waveSurfer = waveSurferInstanceRef.current;
    const regionsPlugin = regionsPluginRef.current;
    if (!waveSurfer || !regionsPlugin) return;

    clearPlayingDetectionShade();
    scrollRegionIntoView(waveSurfer, label, spectrogramContainerRef.current?.clientWidth ?? 0);
    isAwaitingSeekRef.current = true;
    waveSurfer.setTime(label.start);

    const shade = regionsPlugin.addRegion({
      start: label.start,
      end: label.end,
      color: alpha(theme.palette.success.light, 0.45),
      drag: false,
      resize: false,
    });
    revealRegionShadeUpTo(shade, label.start);
    playingDetectionShadeRef.current = shade;

    void waveSurfer.play();
  };

  const goToDetection = (detectionIndex: number) => {
    if (!labelsRef.current.length) {
      enqueueSnackbar('There are no detections', { variant: 'info', preventDuplicate: true });
      return;
    }
    if (detectionIndex < 0) {
      enqueueSnackbar('This is the first detection', { variant: 'info', preventDuplicate: true });
      return;
    }
    if (detectionIndex >= labelsRef.current.length) {
      enqueueSnackbar('This is the last detection', { variant: 'info', preventDuplicate: true });
      return;
    }
    setCurrentDetectionIndex(detectionIndex);
    playLabel(labelsRef.current[detectionIndex]);
  };

  const goToFirstDetection = () => {
    const firstDetection = labelsRef.current[0]
    if (firstDetection) waveSurferInstanceRef.current?.setScrollTime(firstDetection.start);
    goToDetection(0);
  };

  return {
    goToFirstDetection,
    goToPreviousDetection: () => goToDetection(currentDetectionIndex - 1),
    goToNextDetection: () => goToDetection(currentDetectionIndex + 1),
  };
};
