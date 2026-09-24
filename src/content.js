// ---------------------------------------------------------------------------
// ALL editable copy lives here. Nothing else in the codebase hardcodes text.
//
// Anything in [square brackets] is a value I could not verify from public
// sources (LinkedIn was not reachable from the build environment). Replace it;
// the layout does not depend on text length.
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Prakhar Goyal',
  handle: '@vibecoder24',
  role: 'Product · 3D · AI',
  tagline: 'I build products where the interface is a space, not a page.',
  location: 'Hyderabad, IN',
  intro:
    'Co-founder and Head of Products at Foyr for a decade of browser-based 3D. Now founder of Build10x, turning domain knowledge into AI products that ship.',
  email: 'prakhar@buildtenx.ai',
  links: [
    { label: 'GitHub', href: 'https://github.com/vibecoder24' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/goyal-prakhar/' },
    { label: 'Build10x', href: 'https://buildtenx.ai' },
  ],
  // Drop a square photo at /public/me.jpg and the "About" section turns it
  // into a particle head. Until then a generated placeholder head is used.
  photo: '/me.jpg',
};

export const about = {
  heading: 'A decade of turning geometry into product.',
  paragraphs: [
    'I co-founded Foyr and ran product for Foyr Neo: a cloud 3D interior design tool where a designer goes from floor plan to a 4K photorealistic render in minutes, entirely in the browser. Before that I co-founded RealtyAI, bringing VR walkthroughs to real estate. I started out as an engineer at Cypress Semiconductor and did an MBA at the Indian School of Business.',
    'Today I run Build10x, an AI product practice. I take a founder\'s domain knowledge and turn it into precise, shippable feature specs, then build them with a small senior team: permit-filing agents, film script intelligence, evaluation tooling.',
    'I think in systems, write code when it moves things faster, and care about the millisecond between intent and feedback.',
  ],
  // Fast facts rendered as a HUD grid beside the particle head.
  facts: [
    { k: 'Base', v: 'Hyderabad, India' },
    { k: 'Focus', v: '3D UX · AI agents · Product' },
    { k: 'Years in 3D', v: '10+' },
    { k: 'Founded', v: 'RealtyAI · Foyr · Build10x' },
    { k: 'Education', v: 'MBA, ISB' },
    { k: 'Stack', v: 'Three.js · Next · Python' },
  ],
};

// Projects appear as panels along the corridor inside the screen, in order.
export const projects = [
  {
    id: 'foyr-neo',
    title: 'Foyr Neo',
    subtitle: 'Cloud 3D interior design: floor plan to 4K render, in a browser',
    year: '2015–2024',
    description:
      'Co-founded Foyr and led product for Neo, a no-learning-curve 3D editor for interior designers. 2D plans, 3D modelling, a curated furniture catalogue and photorealistic rendering in five minutes or less. Nasscom League winner.',
    stat: { n: '5 min', label: 'plan to render' },
    tags: ['WebGL', 'Real-time 3D', 'Rendering', 'Product lead'],
    href: 'https://foyr.com/neo-interior-design-software/',
    accent: 0x6cf5c2,
    shape: 'room',
  },
  {
    id: 'zermit',
    title: 'Zermit / Kelly',
    subtitle: 'Conversational agent that files residential building permits',
    year: '2025–2026',
    description:
      'Takes a homeowner from "I need a permit" to a filed application. Universal eligibility card, a two-layer over-the-counter engine, and a 96-scenario regression harness over a hand-curated knowledge base of California jurisdictions.',
    stat: { n: '96', label: 'scenario harness' },
    tags: ['LLM agents', 'Next.js', 'Python', 'Playwright'],
    href: 'https://permit-frontend-sand.vercel.app',
    accent: 0xffb86b,
    shape: 'stack',
  },
  {
    id: 'realtyai',
    title: 'RealtyAI',
    subtitle: 'VR walkthroughs and analytics for real estate',
    year: '[20xx–20xx]',
    description:
      'Co-founded RealtyAI to bring virtual reality walkthroughs, data research and analytics to real-estate sales and retail leasing. [Add one line on scale or a customer.]',
    stat: { n: 'VR', label: 'for real estate' },
    tags: ['VR', '3D', 'Co-founder'],
    href: '#',
    accent: 0xc4a3ff,
    shape: 'pin',
  },
  {
    id: 'eonverse',
    title: 'Eonverse AI',
    subtitle: 'Script intelligence and storyboard generation for film production',
    year: '2026',
    description:
      'Scoped and led a 13-module AI programme: scene breakdown, character extraction, pacing analysis, artist and location matching, and storyboard generation with pose control.',
    stat: { n: '13', label: 'AI modules' },
    tags: ['GenAI', 'Vision', 'Product scoping'],
    href: '#',
    accent: 0xc4a3ff,
    shape: 'film',
  },
  {
    id: 'tripvault',
    title: 'TripVault',
    subtitle: 'One place for a group trip: itinerary, documents, reminders',
    year: '2026',
    description:
      'Started as a single HTML itinerary that got edited into chaos. Rebuilt as an assistant that keeps everyone in the group looking at the same plan. Featured in Vibecode 30.',
    stat: { n: '1', label: 'source of truth' },
    tags: ['TypeScript', 'AI assistant', 'Consumer'],
    href: 'https://trip-vault-ai.vercel.app',
    accent: 0x6cf5c2,
    shape: 'map',
  },
  {
    id: 'agent-eval',
    title: 'LLM Agent Eval',
    subtitle: 'Open-source tracing, prompt management and test cases for agents',
    year: '2026',
    description:
      'A Langfuse-inspired tool for the unglamorous part of shipping agents: seeing what they actually did, versioning prompts, and running the same cases every time.',
    stat: { n: 'OSS', label: 'tooling' },
    tags: ['Observability', 'Node', 'DX'],
    href: 'https://github.com/vibecoder24/llm-agent-eval',
    accent: 0xffb86b,
    shape: 'graph',
  },
];

// Skills are grouped into orbits. The first group sits closest to the core.
export const skills = [
  {
    group: '3D & Graphics',
    items: ['Three.js', 'WebGL', 'Real-time rendering', 'Photoreal pipelines', 'Scene graphs', 'glTF', 'Spatial UX'],
  },
  {
    group: 'Product',
    items: ['Discovery', 'Spec writing', 'Roadmaps', 'Pricing', 'Metrics', 'Design systems'],
  },
  {
    group: 'AI',
    items: ['LLM agents', 'Evals', 'RAG', 'Prompt design', 'Vision models', 'Multi-agent'],
  },
  {
    group: 'Engineering',
    items: ['TypeScript', 'React / Next', 'Python', 'Node', 'Playwright', 'Vercel'],
  },
];

// Timeline: oldest first. `kind` picks the marker colour.
export const timeline = [
  { year: '[20xx]', title: 'Engineer', org: 'Cypress Semiconductor', note: 'Where the hardware habit of caring about milliseconds started.', kind: 'eng' },
  { year: '[20xx]', title: 'MBA, Marketing & Operations', org: 'Indian School of Business', note: 'Learned to price what I could already build.', kind: 'product' },
  { year: '[20xx]', title: 'Co-founder', org: 'RealtyAI', note: 'VR walkthroughs and analytics for real estate.', kind: '3d' },
  { year: '2015', title: 'Co-founder, Head of Products', org: 'Foyr', note: 'Foyr Neo: browser-based 3D interior design with photoreal renders. Nasscom League winner.', kind: '3d' },
  { year: '[20xx]', title: 'Founder', org: 'CobuildX.ai', note: 'AI deployed at warp speed.', kind: 'ai' },
  { year: '2025', title: 'Founder', org: 'Build10x', note: 'AI product practice. Zermit, Eonverse, TripVault and more.', kind: 'ai' },
];

export const contact = {
  heading: 'Say hello.',
  body: 'Building something spatial, or trying to get an AI feature to actually ship? I like both problems.',
  cta: 'prakhar@buildtenx.ai',
};

// Section ranges on the 0..1 scroll axis. Keep them ordered and contiguous.
export const sections = [
  { id: 'hero', from: 0.0, to: 0.1 },
  { id: 'dive', from: 0.1, to: 0.2 },
  { id: 'projects', from: 0.2, to: 0.56 },
  { id: 'about', from: 0.56, to: 0.7 },
  { id: 'skills', from: 0.7, to: 0.82 },
  { id: 'timeline', from: 0.82, to: 0.93 },
  { id: 'contact', from: 0.93, to: 1.0 },
];
