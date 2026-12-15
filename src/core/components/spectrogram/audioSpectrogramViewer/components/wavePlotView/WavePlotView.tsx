import type { RefObject } from "react";
import type {
  AudioSpectrogramMeasureControls,
  AudioSpectrogramPlaybackControls,
  AudioSpectrogramTimelineControls,
  AudioSpectrogramZoomControls,
} from "../../types";
import { formatClockTime } from "../../utils/formatPlaybackTime";
import { getZoomSelection } from "../../utils/selectionHighlight";
import { MeasureSelection } from "../measureSelection/MeasureSelection";
import { RecordingGapOverlay } from "../recordingGapOverlay/RecordingGapOverlay";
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
  timeline: AudioSpectrogramTimelineControls;
  isReadyAudio: boolean;
}

export const WavePlotView = ({
  spectrogramContainerRef,
  zoom,
  measure,
  playback,
  timeline: { timelineStartMs, recordingStartOffsetSeconds, goToRecordingStart },
  isReadyAudio,
}: WavePlotViewProps) => {
  const { selection, onDragStart, onDragMove, onDragEnd } = zoom;
  const { measureArea, measureBox, isMeasuring, onMeasureStart, onMeasureMove, onMeasureEnd, onMeasureCancel } = measure;
  const zoomSelection = selection ? getZoomSelection(selection) : null;
  const { playbackPosition } = playback;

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
        {zoomSelection && (
          <ZoomSelectionHighlight
            style={{
              left: zoomSelection.startSelection,
              width: zoomSelection.selectionWidth,
            }}
          />
        )}
        {measureArea && measureBox && (
          <MeasureSelection measureArea={measureArea} measureBox={measureBox} isMeasuring={isMeasuring} />
        )}
        <ProgressTimeTooltip style={{ transform: `translateX(${playbackPosition.progressLinePx}px)` }}>
          {formatClockTime(timelineStartMs, playbackPosition.currentTime)}
        </ProgressTimeTooltip>
      </WavePlotWrapper>
    </WavePlotContainer>
  );
};
