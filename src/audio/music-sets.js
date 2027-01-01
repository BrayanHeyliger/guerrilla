// Layered music of each map (rebuilt with the tools kept outside the repo; see docs in src/audio/layers.js).
// Every loop file is  [last PAD s of the loop] + loop + [first PAD s of the loop], so looping PAD → PAD + length is
// seamless whatever delay an mp3 decoder adds. Files are stored at GAIN and brought back up when played.
export const PAD = 0.25, GAIN = 0.6;
export const LAYERS = ['calma', 'ritmo', 'pelea'];
export const CUES = ['inicio', 'racha', 'noqueado', 'ultimo-minuto', 'victoria', 'derrota'];
export const SETS = {
  'playa': {
    'bpm': 124,
    'beats': 32,
    'bpmFinal': 138
  },
  'paraiso': {
    'bpm': 160,
    'beats': 32,
    'bpmFinal': 176
  },
  'tidewater': {
    'bpm': 126,
    'beats': 32,
    'bpmFinal': 138
  },
  'kelpline': {
    'bpm': 172,
    'beats': 32,
    'bpmFinal': 180
  },
  'halyard': {
    'bpm': 140,
    'beats': 32,
    'bpmFinal': 152
  },
  'saltpan': {
    'bpm': 128,
    'beats': 32,
    'bpmFinal': 140
  },
  'crossmarket': {
    'bpm': 112,
    'beats': 32,
    'bpmFinal': 124
  },
  'lockgate': {
    'bpm': 144,
    'beats': 32,
    'bpmFinal': 156
  },
  'terraces': {
    'bpm': 126,
    'beats': 32,
    'bpmFinal': 138
  },
  'menu': {
    'bpm': 96,
    'beats': 64
  }
};
// stages that share another stage's music
export const SAME_AS = { cargo: 'kelpline' };
