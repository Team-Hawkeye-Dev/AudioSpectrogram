import type { RefObject } from "react";
import type {
  AudioSpectrogramMeasureControls,
  AudioSpectrogramHoverControls,
  AudioSpectrogramPlaybackControls,
  AudioSpectrogramTimelineControls,
  AudioSpectrogramZoomControls,
} from "../../types";
<<<<<<< HEAD
import { timeFormat } from "../../utils/formatPlaybackTime";
import { formatMeasureFrequency } from "../../utils/formatMeasureValues";
=======
import { formatClockTime } from "../../utils/formatPlaybackTime";
>>>>>>> 4b1cce94b83525e191613d88489347a6f53b53c0
import { getZoomSelection } from "../../utils/selectionHighlight";
import { MeasureSelection } from "../measureSelection/MeasureSelection";
import { RecordingGapOverlay } from "../recordingGapOverlay/RecordingGapOverlay";
import {
  ClearMeasureButton,
  ClearMeasureOverlay,
  HoverTooltip,
  ProgressTimeTooltip,
  WavePlotContainer,
  WavePlotWrapper,
  ZoomSelectionHighlight,
} from "./WavePlotView.styles";
import { Tooltip } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import { HOVER_TOOLTIP_OFFSET_PX } from "../../consts";

interface WavePlotViewProps {
  spectrogramContainerRef: RefObject<HTMLDivElement | null>;
  zoom: AudioSpectrogramZoomControls;
  measure: AudioSpectrogramMeasureControls;
  hover: AudioSpectrogramHoverControls;
  playback: AudioSpectrogramPlaybackControls;
  timeline: AudioSpectrogramTimelineControls;
  isReadyAudio: boolean;
}

export const WavePlotView = ({
  spectrogramContainerRef,
  zoom,
  measure,
  hover,
  playback,
  timeline: { timelineStartMs, recordingStartOffsetSeconds, goToRecordingStart },
  isReadyAudio,
}: WavePlotViewProps) => {
  const { selection, onDragStart, onDragMove, onDragEnd } = zoom;
  const { measureArea, measureBox, isMeasuring, onMeasureStart, onMeasureMove, onMeasureEnd, onMeasureCancel } = measure;
  const zoomSelection = selection ? getZoomSelection(selection) : null;
  const { hoverPoint, onHoverMove, onHoverLeave } = hover;
  const { playbackPosition } = playback;

  const hasCommittedMeasure = !!measureArea && !isMeasuring;

  const hoverTooltipPosition = hoverPoint && {
    left: hoverPoint.xPx + HOVER_TOOLTIP_OFFSET_PX,
    top: hoverPoint.yPx + HOVER_TOOLTIP_OFFSET_PX,
  };
  const hoverTooltipText = hoverPoint &&
    `F: ${formatMeasureFrequency(hoverPoint.frequencyHz)}, T: ${timeFormat(hoverPoint.timeSeconds)}`;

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
          onHoverMove(event);
        }}
        onPointerUp={(event) => {
          onDragEnd(event);
          onMeasureEnd();
        }}
        onPointerLeave={onHoverLeave}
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
        {zoomSelection && <ZoomSelectionHighlight style={zoomSelection} />}
        {measureArea && measureBox && (
          <MeasureSelection measureArea={measureArea} measureBox={measureBox} isMeasuring={isMeasuring} />
        )}
        <ProgressTimeTooltip style={{ transform: `translateX(${playbackPosition.progressLinePx}px)` }}>
          {formatClockTime(timelineStartMs, playbackPosition.currentTime)}
        </ProgressTimeTooltip>
        {hoverTooltipPosition && (
          <HoverTooltip style={hoverTooltipPosition}>{hoverTooltipText}</HoverTooltip>
        )}
      </WavePlotWrapper>
    </WavePlotContainer>
  );
};
