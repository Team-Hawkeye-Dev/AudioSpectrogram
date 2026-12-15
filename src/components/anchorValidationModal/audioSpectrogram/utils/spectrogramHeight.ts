import { TIME_AXIS_HEIGHT_PX } from '../consts/audioSpectrogram.consts';

export const getSpectrogramHeightPx = (container: HTMLElement) => container.clientHeight - TIME_AXIS_HEIGHT_PX;
