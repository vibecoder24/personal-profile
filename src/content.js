// ---------------------------------------------------------------------------
// All copy lives here. Anything in [square brackets] is unverified; replace it.
// The frames carry no text; the only words are the HUD room names, the nav
// labels and, in play mode, one caption per playable room.
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Prakhar Goyal',
  first: 'Prakhar',
  role: 'Product · 3D · AI',
  location: 'Hyderabad, IN',
  email: 'prakhar@buildtenx.ai',
  links: [
    { label: 'GitHub', href: 'https://github.com/vibecoder24' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    { label: 'Build10x', href: 'https://buildtenx.ai' },
  ],
};

// The rooms of the house, in frame order (see CONCEPT.md).
// `label` is the nav tooltip, `hud` the name in the corner chip.
export const rooms = [
  { id: 'desk', label: 'Start', hud: 'The study' },
  {
    id: 'foyr', label: 'Foyr Neo', hud: 'Design studio',
    // the one line on the frame (and in play mode)
    caption: 'Co-founded Foyr, a design tool for interiors, and ran product there for eight years. Press Play to rearrange the room.',
    playCaption: 'Drag a piece to move it. Click one to turn it by the knob or pick another from the pictures. Drag the floor to look around. Scroll on when done.',
    link: { label: 'foyr.com', href: 'https://foyr.com' },
  },
  { id: 'gallery', label: 'Photography', hud: 'Living room' },
  { id: 'zermit', label: 'Zermit', hud: 'Under renovation' },
  {
    id: 'travel', label: 'Travel', hud: 'The traveller’s room',
    caption: 'I travel a lot. Somewhere along the way I built an app for it. Press Play to pack.',
    playCaption: 'Drag a souvenir into the suitcase to pack it. Charminar stays on the shelf: that one is home. Scroll on when done.',
    // link: [TripVault: add the URL once it is live]
  },
  { id: 'about', label: 'About', hud: 'Reading corner' },
  { id: 'contact', label: 'Contact', hud: 'Say hello' },
];
