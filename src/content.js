// ---------------------------------------------------------------------------
// All copy lives here. Anything in [square brackets] is unverified; replace it.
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

// The landing: the first line, then the second as the house rises.
export const hero = {
  title: 'Hi, I’m Prakhar.',
  line1: 'I build spaces. Tools for designing rooms, filing permits, planning trips.',
  line2: 'This is my house.',
  cta: 'Look around',
  // the beat after the landing: the scroll stops here and the story is told before the house
  story: {
    lines: [
      'Every room is something I’ve made. Engineer first, then product: eight years co-founding Foyr, a browser tool that turns a floor plan into a rendered room.',
      'Now Build10x: an agent that files building permits, a planner for group trips, and whatever comes next. Let me show you around.',
    ],
  },
};

// The rooms of the house, in scroll order. `panel` is the glass card beside the room:
// a title, two lines, three bullets, and what the button does.
export const rooms = [
  {
    id: 'desk', label: 'The study',
    panel: {
      title: 'The study',
      body: 'Where everything starts. Product lead by day, browser-3D tinkerer by night.',
      bullets: ['Head of Products at Foyr for eight years', 'Builds in Three.js, ships with AI', 'Based in Hyderabad'],
    },
  },
  {
    id: 'foyr', label: 'Design studio',
    panel: {
      title: 'Design studio',
      body: 'Co-founded Foyr, a browser tool that takes a floor plan to a rendered room in minutes. Ran product there for eight years.',
      bullets: ['Co-founder, Head of Products', 'Floor plan to render, in a browser', 'Step inside to rearrange the room'],
      link: { label: 'foyr.com', href: 'https://foyr.com' },
    },
    playCaption: 'Drag a piece to move it. Click one to turn it by the knob or pick another from the pictures. Drag the floor to look around. Scroll on when done.',
  },
  {
    id: 'zermit', label: 'Under renovation',
    panel: {
      title: 'Under renovation',
      body: 'Rooms don’t build themselves. Every renovation starts with a permit, and Zermit is the agent that reads the rules and files it.',
      bullets: ['Co-founder, RealtyAI', 'Permits for homes in the US', 'Step inside to hang the drywall'],
    },
    playCaption: 'Drag a sheet of drywall onto the studs. Click the rolled plan to see what is being built. Scroll on when done.',
  },
  {
    id: 'travel', label: 'The traveller’s room',
    panel: {
      title: 'The traveller’s room',
      body: 'I travel a lot. Somewhere along the way I built an app for it.',
      bullets: ['Twenty-six places pinned, Hyderabad as home', 'TripVault, a trip planner', 'Step inside to pack the suitcase'],
    },
    playCaption: 'Drag a souvenir into the suitcase to pack it. Charminar stays on the shelf: that one is home. Scroll on when done.',
  },
  {
    id: 'gallery', label: 'Living room',
    panel: {
      title: 'Living room',
      body: 'Wildlife photography when I’m not shipping. The prints on the wall are mine.',
      bullets: ['[Places and species to come]', '[Instagram link]', 'Step inside to see the prints'],
    },
    playCaption: 'Pick a print to get closer. [The prints are stand-ins until the photographs arrive.] Scroll on when done.',
  },
  {
    id: 'about', label: 'Reading corner',
    panel: {
      title: 'Reading corner',
      body: 'Engineer first, then an MBA, then a decade of product. The toolkit on the table is the short version.',
      bullets: ['Cypress Semiconductor, then ISB', 'Eight years building Foyr', 'Now RealtyAI and Build10x'],
      link: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    },
    playCaption: 'Hover the things on the table. Scroll on when done.',
  },
];

// The flat sections after the house. First the work the rooms do not cover.
export const shipped = {
  title: 'Things I’ve shipped',
  line: 'The rooms tell the story. This is the list.',
  items: [
    { title: 'Foyr Neo', sub: 'Floor plan to 4K render, in a browser', year: '2015–2024', body: 'Co-founded Foyr and led product for Neo, a no-learning-curve 3D editor for interior designers: 2D plans, 3D modelling, a curated catalogue and a photoreal render in five minutes or less.', href: 'https://foyr.com', link: 'foyr.com' },
    { title: 'Zermit', sub: 'An agent that files residential building permits', year: '2025–2026', body: 'Takes a homeowner from “I need a permit” to a filed application. A universal eligibility card, an over-the-counter engine and a 96-scenario regression harness over hand-curated California jurisdictions.' },
    { title: 'TripVault', sub: 'One place for a group trip', year: '2026', body: 'Started as a single HTML itinerary that got edited into chaos. Rebuilt as an assistant that keeps everyone in the group looking at the same plan. Featured in Vibecode 30.' },
    { title: 'Eonverse AI', sub: 'Script intelligence for film production', year: '2026', body: 'Scoped and led a 13-module AI programme: scene breakdown, character extraction, pacing analysis, artist and location matching, and storyboards with pose control.' },
    { title: 'LLM Agent Eval', sub: 'Tracing, prompts and test cases for agents', year: '2026', body: 'Open source, Langfuse-inspired, for the unglamorous part of shipping agents: seeing what they actually did, versioning prompts, running the same cases every time.' },
    { title: 'Build10x', sub: 'Where the next things get made', year: 'Now', body: 'A small studio that builds AI products with and for other teams. The rooms above, the permit agent and the trip planner all came out of it.', href: 'https://buildtenx.ai', link: 'buildtenx.ai' },
  ],
};

export const toolkit = {
  title: 'The toolkit',
  groups: [
    { name: '3D', items: ['Three.js', 'WebGL', 'Real-time rendering', 'Photoreal pipelines', 'Scene graphs', 'glTF', 'Spatial UX'] },
    { name: 'Product', items: ['Discovery', 'Spec writing', 'Roadmaps', 'Pricing', 'Metrics', 'Design systems'] },
    { name: 'AI', items: ['LLM agents', 'Evals', 'RAG', 'Prompt design', 'Vision models', 'Multi-agent'] },
    { name: 'Engineering', items: ['TypeScript', 'React / Next', 'Python', 'Node', 'Playwright', 'Vercel'] },
  ],
};

// The story, laid out like a resume: years, role, where, what. Newest first. Brackets = unverified.
export const story = {
  title: 'How I got here',
  steps: [
    { years: '2025 – now', role: 'Founder', org: 'Build10x', body: 'A small studio building AI products with and for other teams: Zermit, an agent that files residential building permits; TripVault, a group trip planner; script intelligence and storyboards for Eonverse; an open-source eval tool for agents.' },
    { years: '2025 – 2026', role: 'Co-founder', org: 'RealtyAI', body: 'Zermit, from “I need a permit” to a filed application: a universal eligibility card, an over-the-counter engine and a 96-scenario regression harness over hand-curated California jurisdictions.' },
    { years: '2015 – 2024', role: 'Co-founder, Head of Products', org: 'Foyr', body: 'Led product for Neo, a no-learning-curve 3D editor for interior designers: 2D plans, 3D modelling, a curated catalogue and a photoreal render in five minutes or less. Nasscom League winner.' },
    { years: '[20xx – 20xx]', role: 'MBA', org: 'Indian School of Business', body: '[The switch from building things to deciding what gets built.]' },
    { years: '[20xx – 20xx]', role: '[Engineer]', org: 'Cypress Semiconductor', body: '[Where the habit of reading the spec before the demo comes from.]' },
  ],
};

export const contact = {
  title: 'Say hello',
  cards: [
    { label: 'Email', sub: profile.email, href: `mailto:${profile.email}` },
    { label: 'LinkedIn', sub: 'goyal-prakhar', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    { label: 'GitHub', sub: 'vibecoder24', href: 'https://github.com/vibecoder24' },
  ],
};
