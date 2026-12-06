import type { CefrLevel } from '../types';

export interface VoicePreset {
  id: string;
  label: string;
  engine: 'fish' | 'browser';
  lang: 'en-US' | 'en-GB';
  rate: number;
  paceTag: string;
}

const LEVEL_VOICES: Record<CefrLevel, VoicePreset[]> = {
  'A1-A2': [
    {
      id: 'a1-fish-gentle',
      label: 'Fish AI · Simple Tutor',
      engine: 'fish',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Beginner · 1.0x',
    },
    {
      id: 'a1-browser-us',
      label: 'Clear US · Simple',
      engine: 'browser',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Beginner · 1.0x',
    },
    {
      id: 'a1-browser-uk',
      label: 'Clear UK · Simple',
      engine: 'browser',
      lang: 'en-GB',
      rate: 1.0,
      paceTag: 'Beginner · 1.0x',
    },
  ],
  'B1-B2': [
    {
      id: 'b1-fish-steady',
      label: 'Fish AI · Everyday Coach',
      engine: 'fish',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Intermediate · 1.0x',
    },
    {
      id: 'b1-browser-us',
      label: 'Natural US · Everyday',
      engine: 'browser',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Intermediate · 1.0x',
    },
    {
      id: 'b1-browser-uk',
      label: 'Natural UK · Everyday',
      engine: 'browser',
      lang: 'en-GB',
      rate: 1.0,
      paceTag: 'Intermediate · 1.0x',
    },
  ],
  'C1-C2': [
    {
      id: 'c1-fish-fluent',
      label: 'Fish AI · Native Fluency',
      engine: 'fish',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Advanced · 1.0x',
    },
    {
      id: 'c1-browser-us',
      label: 'Fluent US · Native',
      engine: 'browser',
      lang: 'en-US',
      rate: 1.0,
      paceTag: 'Advanced · 1.0x',
    },
    {
      id: 'c1-browser-uk',
      label: 'Fluent UK · Native',
      engine: 'browser',
      lang: 'en-GB',
      rate: 1.0,
      paceTag: 'Advanced · 1.0x',
    },
  ],
};

export function getVoicesForLevel(level: CefrLevel, fishAudioConfigured: boolean): VoicePreset[] {
  const list = LEVEL_VOICES[level];
  return fishAudioConfigured ? list : list.filter((v) => v.engine !== 'fish');
}
