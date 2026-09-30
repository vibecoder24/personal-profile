// ---------------------------------------------------------------------------
// All copy lives here. Anything in [square brackets] is unverified; replace it.
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Prakhar Goyal',
  first: 'Prakhar',
  role: 'Product · 3D · AI',
  location: 'Hyderabad, IN',
  line: 'I build products out of proven parts. Ten years of 3D in the browser, now AI features that actually ship.',
  email: 'prakhar@buildtenx.ai',
  links: [
    { label: 'GitHub', href: 'https://github.com/vibecoder24' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    { label: 'Build10x', href: 'https://buildtenx.ai' },
  ],
};

// The rooms of the house, in walking order (see CONCEPT.md). One headline,
// one line and at most one call to action each. `cta: null` means the link
// for that room lives in the hover/click layer, not on the fold.
export const rooms = [
  {
    id: 'desk', label: 'Start',
    headline: 'Hi, my<br>name is Prakhar.',
    line: profile.line,
    cta: { label: 'Get in touch', href: `mailto:${profile.email}` },
  },
  {
    id: 'foyr', label: 'Foyr Neo',
    headline: 'Co-founded Foyr.',
    line: 'Floor plan to 4K render in a browser, in minutes.',
    cta: { label: 'Visit foyr.com', href: 'https://foyr.com' },
  },
  {
    id: 'gallery', label: 'Photography',
    headline: 'I shoot wildlife when I’m not shipping.',
    line: '[One line about where the photographs come from.]',
    cta: { label: '[See the photos]', href: '#' },
  },
  {
    id: 'zermit', label: 'Zermit',
    headline: 'Rooms don’t build themselves.',
    line: '[One line about permits, without naming the product.]',
    cta: null,
  },
  {
    id: 'travel', label: 'Travel',
    headline: 'I travel a lot.',
    line: 'Somewhere along the way I built an app for it.',
    cta: null,
  },
  {
    id: 'about', label: 'About',
    headline: 'About me.',
    line: '[The bio in four sentences.]',
    cta: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
  },
  {
    id: 'contact', label: 'Contact',
    headline: 'Say hello.',
    line: 'Email is best. GitHub, LinkedIn and Build10x are one click away.',
    cta: { label: profile.email, href: `mailto:${profile.email}` },
  },
];
