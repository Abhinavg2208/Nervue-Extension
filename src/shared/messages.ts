import type { TailorResult } from './tailor';

// Content script → Background
export type ContentMessage =
  | { type: 'JD_EXTRACTED'; payload: { text: string; title: string; url: string } };

// Background → Side Panel
export type BackgroundMessage =
  | { type: 'JD_READY'; payload: { text: string; title: string; hash: string } }
  | { type: 'TAILOR_DONE'; result: TailorResult }
  | { type: 'RETAILOR_DONE'; result: TailorResult }
  | { type: 'ERROR'; error: string };

// Side Panel → Background
export type PanelMessage =
  | { type: 'TAILOR_REQUEST'; resumeText: string; jdText: string; jobTitle: string }
  | { type: 'RETAILOR_REQUEST'; currentResumeText: string; jdText: string; targetRole: string; instructions: string }
  | { type: 'GET_STATE' };

export const SIDE_PANEL_PORT = 'side-panel';
