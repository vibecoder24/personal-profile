// ---------------------------------------------------------------------------
// All copy lives here. Anything in [square brackets] is unverified; replace it.
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Prakhar Goyal',
  first: 'Prakhar',
  role: 'Product · 3D · AI',
  // The label under the name in the corner slate.
  roleShort: 'Product · 3D · AI',
  // What types itself onto the CRT in fold 1.
  screenLine: 'assembled, not built.',
  location: 'Hyderabad, IN',
  line: 'I build products out of proven parts. Ten years of 3D in the browser, now AI features that actually ship.',
  email: 'prakhar@buildtenx.ai',
  links: [
    { label: 'GitHub', href: 'https://github.com/vibecoder24' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    { label: 'Build10x', href: 'https://buildtenx.ai' },
  ],
};

// Folds, in order. Only `desk` is built so far; the rest are the agreed plan.
export const folds = [
  { id: 'desk', label: 'Start' },
  { id: 'foyr', label: 'Foyr Neo' },
  { id: 'zermit', label: 'Zermit' },
  { id: 'eonverse', label: 'Eonverse' },
  { id: 'tripvault', label: 'TripVault' },
  { id: 'build10x', label: 'Build10x' },
  { id: 'you', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

// Toy palette. Used for the minifig, the console and the letter tiles.
export const palette = {
  paper: 0xf4efe4,      // background
  floor: 0xe6dfd0,
  ink: 0x1f2430,        // text, outlines, screen bezel
  skin: 0xf6c94a,       // minifig head and hands
  torso: 0x2f7cf6,      // minifig shirt
  legs: 0x1f2430,
  console: 0xf2f2f0,    // desk body
  consoleDark: 0xd9d6cf,
  screen: 0x101522,     // screen face when "off"
  screenOn: 0xeaf2ff,   // screen face when "on"
  red: 0xe84a3c,
  yellow: 0xf6c94a,
  blue: 0x2f7cf6,
  green: 0x3cc47c,
  tiles: [0xe84a3c, 0xf6c94a, 0x2f7cf6, 0x3cc47c, 0xff8a3d, 0xa66cff, 0x2fbfd6],
};
