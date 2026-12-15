import type WaveSurfer from 'wavesurfer.js';
import { SYNC_TOLERANCE_PX } from '../consts/audioSpectrogram.consts';
import type { InitialView } from '../types/audioSpectrogram.types';
import type { SyncedXAxisView } from '../../../../store/slices/anchorValidationSectionSlice';

const isOutOfSync = (differencePx: number) => Math.abs(differencePx) >= SYNC_TOLERANCE_PX;

export const getVisibleXAxisView = (waveSurfer: WaveSurfer): SyncedXAxisView => {
  const pxPerSec = waveSurfer.options.minPxPerSec;
  const visibleWidthPx = waveSurfer.getWidth();
  const startTime = waveSurfer.getScroll() / pxPerSec;
  const visibleSeconds = visibleWidthPx / pxPerSec;

  return { startTime, visibleSeconds };
};

export const followSyncedXAxisView = (waveSurfer: WaveSurfer, syncedXAxisView: SyncedXAxisView, applyXZoomView: (view: InitialView) => void) => {
  const currentPxPerSec = waveSurfer.options.minPxPerSec;
  const currentScrollPx = waveSurfer.getScroll();
  const visibleWidthPx = waveSurfer.getWidth();

  const targetPxPerSec = visibleWidthPx / syncedXAxisView.visibleSeconds;
  const targetScrollPx = syncedXAxisView.startTime * targetPxPerSec;
  const zoomDifferencePx = (targetPxPerSec - currentPxPerSec) * syncedXAxisView.visibleSeconds;
  const scrollDifferencePx = targetScrollPx - currentScrollPx;

  if (isOutOfSync(zoomDifferencePx)) {
    applyXZoomView({ minPxPerSec: targetPxPerSec, scrollTime: syncedXAxisView.startTime });
    return;
  }
  if (isOutOfSync(scrollDifferencePx)) waveSurfer.setScroll(targetScrollPx);
};
