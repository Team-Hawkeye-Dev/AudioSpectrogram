import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Instance as PopperInstance } from "@popperjs/core";
import type { MeasureArea, MeasureBox } from "../../types";
import { MeasureStats } from "../measureStats/MeasureStats";
import { MeasureSelectionBox, MeasureTooltip } from "./MeasureSelection.styles";
import { MIN_MEASURE_HEIGHT_PX, MIN_MEASURE_WIDTH_PX } from "../../../../../../components/anchorValidationModal/audioSpectrogram/consts/audioSpectrogram.consts";

export interface MeasurePoint {
  timeSeconds: number;
  frequencyHz: number;
}

export interface PointerPx {
  xPx: number;
  yPx: number;
}

export interface MeasureAreaScale {
  pxPerSecond: number;
  pxPerHz: number;
}

interface MeasureBoxInput extends MeasureAreaScale {
  scrollPx: number;
  maxFrequencyHz: number;
}
export const getPointerPx = (event: PointerEvent<HTMLElement>): PointerPx => {
  const plotRect = event.currentTarget.getBoundingClientRect();
  return {
    xPx: event.clientX - plotRect.left,
    yPx: event.clientY - plotRect.top,
  };
};

export const getMeasurePointFromPx = (
  scrolledPx: number,
  heightFromBottomPx: number,
  { pxPerSecond, pxPerHz }: MeasureAreaScale,
): MeasurePoint => ({
  timeSeconds: scrolledPx / pxPerSecond,
  frequencyHz: heightFromBottomPx / pxPerHz,
})

export const isSameMeasurePoint = (
  startPoint: MeasurePoint,
  endPoint: MeasurePoint,
): boolean => startPoint.timeSeconds === endPoint.timeSeconds && startPoint.frequencyHz === endPoint.frequencyHz

export const normalizeMeasureArea = (
  startPoint: MeasurePoint,
  endPoint: MeasurePoint, 
): MeasureArea => ({
  startTimeSeconds: Math.min(startPoint.timeSeconds, endPoint.timeSeconds),
  endTimeSeconds: Math.max(startPoint.timeSeconds, endPoint.timeSeconds),
  startFrequencyHz: Math.min(startPoint.frequencyHz, endPoint.frequencyHz),
  endFrequencyHz: Math.max(startPoint.frequencyHz, endPoint.frequencyHz),
})

export const isMeasureAreaTooSmall = ({
  startTimeSeconds, 
  endTimeSeconds, 
  startFrequencyHz, 
  endFrequencyHz,
}: MeasureArea, 
{ pxPerSecond, pxPerHz }: MeasureAreaScale): boolean => {
  const widthPx = (endTimeSeconds - startTimeSeconds) * pxPerSecond;
  const heightPx = (endFrequencyHz - startFrequencyHz) * pxPerHz;
  return widthPx < MIN_MEASURE_WIDTH_PX && heightPx < MIN_MEASURE_HEIGHT_PX;
}

export const getMeasureBox = (
  {
    startTimeSeconds,
    endTimeSeconds,
    startFrequencyHz,
    endFrequencyHz,
  }: MeasureArea,
  { pxPerSecond, pxPerHz, scrollPx, maxFrequencyHz }: MeasureBoxInput,
): MeasureBox => ({
  left: startTimeSeconds * pxPerSecond - scrollPx,
  top: (maxFrequencyHz - endFrequencyHz) * pxPerHz,
  width: (endTimeSeconds - startTimeSeconds) * pxPerSecond,
  height: (endFrequencyHz - startFrequencyHz) * pxPerHz,
})

interface MeasureSelectionProps {
  measureArea: MeasureArea;
  measureBox: MeasureBox;
  isMeasuring: boolean;
}

export const MeasureSelection = ({ measureArea, measureBox, isMeasuring }: MeasureSelectionProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const popperRef = useRef<PopperInstance | null>(null);
  const isStatsOpen = isMeasuring || isHovered;

  useEffect(() => {
    popperRef.current?.update();
  }, [measureBox]);

  return (
    <MeasureTooltip
      title={<MeasureStats measureArea={measureArea} />}
      placement="top"
      arrow
      disableInteractive
      open={isStatsOpen}
      onOpen={() => setIsHovered(true)}
      onClose={() => setIsHovered(false)}
      slotProps={{ popper: { popperRef } }}
    >
      <MeasureSelectionBox
        style={{
          left: measureBox.left,
          top: measureBox.top,
          width: measureBox.width,
          height: measureBox.height,
        }}
      />
    </MeasureTooltip>
  );
};
