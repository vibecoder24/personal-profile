// HTML layer: one fixed block per section, driven by scroll progress.
// Text comes from content.js; this file only decides *when* it shows.

import { profile, about, projects, skills, timeline, contact, sections } from '../content.js';
import { scroll, within, currentSection, range, scrollToSection, smooth } from '../scroll.js';
import { hex } from '../util.js';
import { L } from '../world/Inner.js';

const $ = (sel) => document.querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Overlay {
  constructor() {
    this.root = $('#overlay');
    this.secs = {};
    this.buildHero();
    this.buildDive();
    this.buildProjects();
    this.buildAbout();
    this.buildSkills();
    this.buildTimeline();
    this.buildContact();
    this.buildHud();
    this.buildNav();
    this.activeProject = -1;
    this.frames = 0; this.fpsT = performance.now(); this.fps = 0;
  }

  sec(id, cls) {
    const s = el('section', `sec ${cls}`);
    s.dataset.id = id;
    this.root.appendChild(s);
    this.secs[id] = s;
    return s;
  }

  buildHero() {
    const s = this.sec('hero', 'hero');
    s.innerHTML = `
      <div class="kicker mono">${esc(profile.role)} · ${esc(profile.location)}</div>
      <h1 class="name">${esc(profile.name)}</h1>
      <div class="row">
        <p>${esc(profile.intro)}</p>
      </div>
      <div class="hint mono"><i></i><span>scroll to stand up</span></div>`;
  }

  buildDive() {
    const s = this.sec('dive', 'dive');
    s.innerHTML = `<div class="kicker mono">into the screen</div><h2>${esc(profile.tagline)}</h2>`;
  }

  buildProjects() {
    const s = this.sec('projects', 'projects');
    this.card = el('div', 'card pe');
    s.appendChild(this.card);
    this.index = el('div', 'index mono', '');
    s.appendChild(this.index);
    this.renderProject(0);
  }

  renderProject(i) {
    const p = projects[i];
    this.card.style.setProperty('--card-accent', hex(p.accent));
    this.card.innerHTML = `
      <div class="meta mono"><b>${String(i + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}</b><span>${esc(p.year)}</span></div>
      <h3>${esc(p.title)}</h3>
      <div class="sub">${esc(p.subtitle)}</div>
      <p>${esc(p.description)}</p>
      <div class="foot">
        <div class="stat">${esc(p.stat.n)}<small>${esc(p.stat.label)}</small></div>
        <div class="chips">${p.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      </div>
      ${p.href && p.href !== '#' ? `<a class="go" href="${esc(p.href)}" target="_blank" rel="noopener">Open project ↗</a>` : ''}`;
    this.index.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b>selected work`;
    this.card.animate([{ opacity: 0.4, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }

  buildAbout() {
    const s = this.sec('about', 'about');
    s.innerHTML = `
      <div class="grid">
        <div class="stack">
          <div class="kicker mono">about</div>
          <h2>${esc(about.heading)}</h2>
          ${about.paragraphs.map((p, i) => `<p class="${i ? 'dim' : ''}">${esc(p)}</p>`).join('')}
          <div class="facts">${about.facts.map((f) => `<div><span>${esc(f.k)}</span><b>${esc(f.v)}</b></div>`).join('')}</div>
        </div>
        <div class="spacer" aria-hidden="true"></div>
      </div>`;
  }

  buildSkills() {
    const s = this.sec('skills', 'skills');
    const cols = ['#6cf5c2', '#ffb86b', '#c4a3ff', '#8fb8ff'];
    s.innerHTML = `
      <div class="kicker mono">toolkit</div>
      <h2>Four orbits, one core.</h2>
      <p class="dim" style="margin-top:12px">Everything I use sits in one of four groups. The inner ring is where I started; the outer rings are how I ship now.</p>
      <div class="legend mono">${skills.map((g, i) => `<span><i style="background:${cols[i % 4]}"></i>${esc(g.group)}</span>`).join('')}</div>`;
  }

  buildTimeline() {
    const s = this.sec('timeline', 'timeline');
    s.innerHTML = `
      <div class="kicker mono">path</div>
      <h2>From silicon to spaces to agents.</h2>
      <div class="tl-list">${timeline.map((m) => `
        <div class="tl-item"><div class="y">${esc(m.year)}</div><h4>${esc(m.title)}</h4><div class="o">${esc(m.org)}</div><p>${esc(m.note)}</p></div>`).join('')}</div>`;
    this.tlItems = [...s.querySelectorAll('.tl-item')];
  }

  buildContact() {
    const s = this.sec('contact', 'contact');
    s.innerHTML = `
      <div class="kicker mono">contact</div>
      <h2>${esc(contact.heading)}</h2>
      <p class="dim" style="margin-top:14px">${esc(contact.body)}</p>
      <a class="big pe" href="mailto:${esc(contact.cta)}">${esc(contact.cta)}</a>
      <div class="links mono">${profile.links.map((l) => `<a class="pe" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</div>`;
  }

  buildHud() {
    const h = $('#hud');
    h.innerHTML = `
      <div class="corner tl"><span><b>${esc(profile.name)}</b></span><span>${esc(profile.handle)}</span></div>
      <div class="corner tr"><span id="hud-sec"><b>hero</b></span><span id="hud-cam">cam 0.00 0.00 0.00</span><div class="bar"><i id="hud-bar"></i></div></div>
      <div class="corner bl"><span id="hud-fps">60 fps</span><span>three.js · webgl2</span></div>
      <div class="corner br"><span id="hud-pct">000%</span><span>${esc(profile.location)}</span></div>`;
    this.hudSec = $('#hud-sec'); this.hudCam = $('#hud-cam'); this.hudBar = $('#hud-bar'); this.hudFps = $('#hud-fps'); this.hudPct = $('#hud-pct');
  }

  buildNav() {
    const n = $('#nav');
    this.navLinks = sections.filter((s) => s.id !== 'dive').map((s) => {
      const a = el('a', '', `<span>${esc(s.id)}</span><i></i>`);
      a.href = `#${s.id}`;
      a.addEventListener('click', (e) => { e.preventDefault(); scrollToSection(s.id); });
      n.appendChild(a);
      return { a, id: s.id };
    });
  }

  /** Fade envelope for a section: quick in, quick out, hold in between. */
  envelope(id, inLen = 0.14, outLen = 0.1) {
    const p = within(id);
    const s = sections.find((x) => x.id === id);
    if (scroll.t < s.from - 0.002 || scroll.t > s.to + 0.002) return 0;
    const fadeIn = inLen > 0 ? smooth(range(p, 0, inLen)) : 1;
    const fadeOut = outLen > 0 ? smooth(1 - range(p, 1 - outLen, 1)) : 1;
    return Math.min(fadeIn, fadeOut);
  }

  update(camera) {
    const t = scroll.t;
    for (const id in this.secs) {
      const e = id === 'hero' ? this.envelope(id, 0, 0.35)
        : id === 'projects' ? this.envelope(id, 0.06, 0.05)
        : id === 'dive' ? this.envelope(id, 0.3, 0.3)
        : id === 'contact' ? this.envelope(id, 0.3, 0)
        : this.envelope(id);
      const s = this.secs[id];
      s.style.opacity = e.toFixed(3);
      s.style.transform = `translateY(${((1 - e) * 24).toFixed(1)}px)`;
      s.classList.toggle('live', e > 0.02);
    }
    // project card describes the panel just ahead of the camera
    const idx = Math.max(0, Math.min(projects.length - 1, Math.floor((L.corridorStart + 4.5 - camera.position.z) / L.corridorStep)));
    if (idx !== this.activeProject) { this.activeProject = idx; this.renderProject(idx); }
    // timeline highlight
    const tp = within('timeline');
    const ti = Math.min(timeline.length - 1, Math.floor(range(tp, 0.1, 0.9) * timeline.length));
    this.tlItems.forEach((it, i) => it.classList.toggle('on', i <= ti));
    // hud + nav
    const cur = currentSection();
    this.hudSec.innerHTML = `<b>${cur.id}</b> ${String(Math.round(within(cur.id) * 100)).padStart(3, '0')}`;
    this.hudPct.textContent = `${String(Math.round(t * 100)).padStart(3, '0')}%`;
    this.hudBar.style.width = `${(t * 100).toFixed(1)}%`;
    const c = camera.position;
    this.hudCam.textContent = `cam ${c.x.toFixed(1)} ${c.y.toFixed(1)} ${c.z.toFixed(1)}`;
    for (const l of this.navLinks) l.a.classList.toggle('on', l.id === cur.id || (cur.id === 'dive' && l.id === 'hero'));
    this.frames++;
    const now = performance.now();
    if (now - this.fpsT > 500) { this.fps = Math.round((this.frames * 1000) / (now - this.fpsT)); this.frames = 0; this.fpsT = now; this.hudFps.textContent = `${this.fps} fps`; }
  }
}
