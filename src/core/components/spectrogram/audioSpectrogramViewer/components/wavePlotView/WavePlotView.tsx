import type { RefObject } from "react";
<<<<<<< HEAD
import type {
  AudioSpectrogramMeasureControls,
  AudioSpectrogramPlaybackControls,
  AudioSpectrogramZoomControls,
} from "../../types";
import { formatClockTime, timeFormat } from "../../utils/formatPlaybackTime";
import { getZoomSelection } from "../../utils/selectionHighlight";
import { MeasureSelection } from "../measureSelection/MeasureSelection";
=======
import type { AudioSpectrogramPlaybackControls, AudioSpectrogramTimelineControls, AudioSpectrogramZoomControls } from "../../types";
import { formatClockTime } from "../../utils/formatPlaybackTime";
import { getZoomSelection } from "../../utils/selectionHighlight";
import { RecordingGapOverlay } from "../recordingGapOverlay/RecordingGapOverlay";
>>>>>>> 9f22412d5ae93591bd5781ea71b2158a3ee8aac7
import {
  ClearMeasureButton,
  ClearMeasureOverlay,
  ProgressTimeTooltip,
  WavePlotContainer,
  WavePlotWrapper,
  ZoomSelectionHighlight,
} from "./WavePlotView.styles";
import { Tooltip } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";

interface WavePlotViewProps {
  spectrogramContainerRef: RefObject<HTMLDivElement | null>;
  zoom: AudioSpectrogramZoomControls;
  measure: AudioSpectrogramMeasureControls;
  playback: AudioSpectrogramPlaybackControls;
  isReadyAudio: boolean;
  timeline: AudioSpectrogramTimelineControls;
}

export const WavePlotView = ({
  spectrogramContainerRef,
  zoom,
  measure,
  playback,
  isReadyAudio,
  timeline: { timelineStartMs, recordingStartOffsetSeconds, goToRecordingStart },
}: WavePlotViewProps) => {
  const { selection, onDragStart, onDragMove, onDragEnd } = zoom;
  const { measureArea, measureBox, isMeasuring, onMeasureStart, onMeasureMove, onMeasureEnd, onMeasureCancel } = measure;
  const zoomSelection = selection ? getZoomSelection(selection) : null;
  const { playbackPosition } = playback;
  const isProgressInGap = playbackPosition.currentTime < recordingStartOffsetSeconds;

  const hasCommittedMeasure = !!measureArea && !isMeasuring;

  const clearMeasureButton = (
    <ClearMeasureButton>
      <DeleteOutlineIcon fontSize='small'/>
    </ClearMeasureButton>
  )

  return (
    <WavePlotContainer>
      <WavePlotWrapper
        ref={spectrogramContainerRef}
        onPointerDown={(event) => {
          if (event.ctrlKey) {
            onMeasureStart(event);
            return;
          }
          onDragStart(event);
        }}
        onPointerMove={(event) => {
          onDragMove(event);
          onMeasureMove(event);
        }}
        onPointerUp={(event) => {
          onDragEnd(event);
          onMeasureEnd();
        }}
        onPointerCancel={onMeasureCancel}
        onLostPointerCapture={onMeasureCancel}
        onContextMenu={(event) => {
          if (event.ctrlKey) event.preventDefault()
        }}
      >
         {playbackPosition.recordingStartPx > 0 && (
          <RecordingGapOverlay
            gapWidthPx={playbackPosition.recordingStartPx}
            recordingStartClockTime={formatClockTime(timelineStartMs, recordingStartOffsetSeconds)}
            onGoToRecording={goToRecordingStart}
          />
>>>>>>> 9f22412d5ae9359
        {zoomSelection && (
          <ZoomSelectionHighlight
            style={zoomSelection}
          />
        )}
        {measureArea && measureBox && (
          <MeasureSelection measureArea={measureArea} measureBox={measureBox} isMeasuring={isMeasuring} />
        )}
         {isReadyAudio && (
          <ClearMeasureOverlay onPointerDown={(event) => event.stopPropagation()}>
            {hasCommittedMeasure ? (
              clearMeasureButton
            ) : (
              <Tooltip title="Use Ctrl + drag to measure" placement="left">
                <span>{clearMeasureButton}</span>
              </Tooltip>
            )}

          </ClearMeasureOverlay>
        )}
        <ProgressTimeTooltip style={{ transform: `translateX(${playbackPosition.progressLinePx}px)` }}>
          {timeFormat(playbackPosition.currentTime)}
        </ProgressTimeTooltip>
        {!isProgressInGap && (
          <ProgressTimeTooltip style={{ left: playbackPosition.progressLinePx }}>
            {formatClockTime(timelineStartMs, playbackPosition.currentTime)}
          </ProgressTimeTooltip>
        )}
      </WavePlotWrapper>
    </WavePlotContainer>
  );
};
