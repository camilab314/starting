export const PHONETIC_SOUNDS: Record<string, string> = {
  's': 'sssss',
  'a': 'ah',
  't': 't',
  'i': 'ih',
  'p': 'puh',
  'n': 'nnnnn',
  'c': 'k',
  'k': 'k',
  'e': 'eh',
  'h': 'huh',
  'r': 'rrrrr',
  'm': 'mmmmm',
  'd': 'duh',
  'g': 'guh',
  'o': 'o',
  'u': 'uh',
  'l': 'lllll',
  'f': 'fffff',
  'b': 'buh',
  'j': 'juh',
  'z': 'zzzzz',
  'w': 'wuh',
  'v': 'vuh',
  'y': 'yuh',
  'x': 'ks',
  'ai': 'ay',
  'oa': 'oh',
  'ie': 'eye',
  'ee': 'ee',
  'or': 'or',
  'ng': 'ng',
  'oo': 'oo',
  'ch': 'ch',
  'sh': 'sh',
  'th': 'th',
  'qu': 'kw',
  'ou': 'ow',
  'oi': 'oy',
  'ue': 'yoo',
  'er': 'er',
  'ar': 'ar'
};

export const JOLLY_PHONICS_GROUPS = [
  {
    id: 1,
    sounds: ['s', 'a', 't', 'i', 'p', 'n'],
    words: ['sat', 'pat', 'tap', 'pan', 'tip', 'sip', 'pin', 'tin', 'nap', 'sap']
  },
  {
    id: 2,
    sounds: ['c', 'k', 'e', 'h', 'r', 'm', 'd'],
    words: ['cat', 'kit', 'hen', 'rat', 'mat', 'dad', 'cap', 'kid', 'red', 'mad']
  },
  {
    id: 3,
    sounds: ['g', 'o', 'u', 'l', 'f', 'b'],
    words: ['got', 'dog', 'sun', 'log', 'fan', 'big', 'bus', 'leg', 'fog', 'bag']
  },
  {
    id: 4,
    sounds: ['ai', 'j', 'oa', 'ie', 'ee', 'or'],
    words: ['jet', 'jam', 'jog', 'job', 'jug'] // Simplified for 3-letter focus, though group 4 adds digraphs
  },
  {
    id: 5,
    sounds: ['z', 'w', 'ng', 'v', 'oo'],
    words: ['zap', 'win', 'wet', 'van', 'vax']
  },
  {
    id: 6,
    sounds: ['y', 'x', 'ch', 'sh', 'th'],
    words: ['yes', 'yap', 'yum', 'box', 'fox']
  },
  {
    id: 7,
    sounds: ['qu', 'ou', 'oi', 'ue', 'er', 'ar'],
    words: ['run', 'car', 'her'] // ar/er are digraphs but often treated as single sounds in blending
  }
];

export const SPACE_THEME = {
  bg: 'bg-[#050505]',
  accent: 'text-[#F27D26]',
  glow: 'shadow-[0_0_15px_rgba(242,125,38,0.5)]',
  star: 'bg-white',
  bolt: 'text-yellow-400'
};
