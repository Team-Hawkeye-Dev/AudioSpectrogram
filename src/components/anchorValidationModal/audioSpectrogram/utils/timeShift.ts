import { MS_PER_SECOND } from "../../../../core/components/spectrogram/audioSpectrogramViewer/consts";

export const shiftRecordingStartTimeMs = (
    recordingStartTimeMs: number | undefined,
    timeShiftSeconds: number,
): number | undefined => {
    if (recordingStartTimeMs === undefined) return 0
    return recordingStartTimeMs + timeShiftSeconds * MS_PER_SECOND
}