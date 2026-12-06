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
      label: 'Fish AI · Gentle Tutor',
      engine: 'fish',
      lang: 'en-US',
      rate: 0.82,
      paceTag: 'Slow · 0.82x',
    },
    {
      id: 'a1-browser-us',
      label: 'Clear US · Slow Tutor',
      engine: 'browser',
      lang: 'en-US',
      rate: 0.8,
      paceTag: 'Slow · 0.80x',
    },
    {
      id: 'a1-browser-uk',
      label: 'Clear UK · Slow Tutor',
      engine: 'browser',
      lang: 'en-GB',
      rate: 0.8,
      paceTag: 'Slow · 0.80x',
    },
  ],
  'B1-B2': [
    {
      id: 'b1-fish-steady',
      label: 'Fish AI · Everyday Coach',
      engine: 'fish',
      lang: 'en-US',
      rate: 0.96,
      paceTag: 'Steady · 0.96x',
    },
    {
      id: 'b1-browser-us',
      label: 'Natural US · Steady',
      engine: 'browser',
      lang: 'en-US',
      rate: 0.95,
      paceTag: 'Steady · 0.95x',
    },
    {
      id: 'b1-browser-uk',
      label: 'Natural UK · Steady',
      engine: 'browser',
      lang: 'en-GB',
      rate: 0.95,
      paceTag: 'Steady · 0.95x',
    },
  ],
  'C1-C2': [
    {
      id: 'c1-fish-fluent',
      label: 'Fish AI · Native Fluency',
      engine: 'fish',
      lang: 'en-US',
      rate: 1.08,
      paceTag: 'Fluent · 1.08x',
    },
    {
      id: 'c1-browser-us',
      label: 'Fluent US · Native Pace',
      engine: 'browser',
      lang: 'en-US',
      rate: 1.08,
      paceTag: 'Fluent · 1.08x',
    },
    {
      id: 'c1-browser-uk',
      label: 'Fluent UK · Native Pace',
      engine: 'browser',
      lang: 'en-GB',
      rate: 1.08,
      paceTag: 'Fluent · 1.08x',
    },
  ],
};

export function getVoicesForLevel(level: CefrLevel, fishAudioConfigured: boolean): VoicePreset[] {
  const list = LEVEL_VOICES[level];
  return fishAudioConfigured ? list : list.filter((v) => v.engine !== 'fish');
}
