import { projects } from "./projects.js?v=20261207-31";
import { caseData, standards, toolkit } from "./cases.js?v=20261207-31";
import { journeyOrder, projectVisual, renderJourney } from "./journey.js?v=20261208-47";
import { mountPocketWatch } from "./pocket-watch.js?v=20261208-47";

const journey = document.querySelector(".chapters");
const home = document.querySelector("#home-view");
const caseView = document.querySelector("#case-view");
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const byId = new Map(projects.map(project => [project.id, project]));
const reveal = motion.matches ? null : new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (!motion.matches) {
      const side = entry.target.dataset.revealSide;
      const transform = side && window.innerWidth >= 760
        ? "translateX(" + (side === "left" ? -34 : 34) + "px)"
        : "translateY(24px)";
      entry.target.animate([{ opacity: .12, transform }, { opacity: 1, transform: "translate(0,0)" }],
        { duration: side ? 660 : 560, easing: "cubic-bezier(.2,.65,.25,1)" });
    }
  }
}, { threshold: .15 });

let currentCase = null;
let disposeCase = [];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(label, className) {
  const node = element("button", className, label);
  node.type = "button";
  return node;
}

function anchor(label, href, className) {
  const node = element("a", className, label);
  node.href = href;
  return node;
}

function picture(imageId, alt, lazy = false) {
  const img = element("img");
  img.src = "media/" + imageId + ".webp";
  img.alt = alt;
  img.decoding = "async";
  if (lazy) img.loading = "lazy";
  return img;
}

function tags(items) {
  const list = element("ul", "tag-list");
  for (const tag of items) list.append(element("li", null, tag));
  return list;
}

function caseURL(id) {
  return "./?proyecto=" + encodeURIComponent(id);
}

function chapterLink(id) {
  return id ? journey.querySelector('a[data-case="' + CSS.escape(id) + '"]') : null;
}

function compareVisual(before, after, labels, caption) {
  const figure = element("figure", "compare");
  const stage = element("div", "compare-stage");
  const line = element("span", "compare-line");
  line.setAttribute("aria-hidden", "true");
  const slider = element("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "100";
  slider.setAttribute("aria-label", "Comparar " + labels[0] + " y " + labels[1]);
  const geometry = button(labels[0], "compare-choice");
  const tensions = button(labels[1], "compare-choice");
  function setTensions(value) {
    slider.value = String(value);
    const share = slider.valueAsNumber;
    figure.style.setProperty("--split", 100 - share + "%");
    line.hidden = share === 0 || share === 100;
    geometry.setAttribute("aria-pressed", String(share === 0));
    tensions.setAttribute("aria-pressed", String(share === 100));
    slider.setAttribute("aria-valuetext", share === 0 ? labels[0] : share === 100 ? labels[1] : share + " % de la vista de tensiones");
  }
  slider.addEventListener("input", () => setTensions(slider.value));
  [geometry, tensions].forEach((control, index) => {
    control.addEventListener("click", () => {
      slider.value = String(index * 100);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
  stage.append(picture(before, "Geometría del bastidor del carro transversal", true),
    picture(after, "Mapa de tensiones de von Mises del bastidor", true), line);
  const controls = element("div", "compare-controls");
  controls.append(geometry, slider, tensions);
  const legend = element("div", "compare-legend");
  const scale = element("div", "compare-scale");
  const ramp = element("span", "compare-ramp");
  ramp.setAttribute("aria-hidden", "true");
  const ticks = element("div", "compare-ticks");
  for (const value of [0, 45, 90, 135]) ticks.append(element("span", null, String(value)));
  scale.append(ramp, ticks);
  legend.append(element("strong", null, "Von Mises · MPa"), element("span", "compare-omitted", "Zonas omitidas"), scale);
  figure.append(stage, controls, legend, element("figcaption", null, caption));
  setTensions(50);
  return { figure, slider, setTensions };
}

function gallery(items) {
  const block = element("section", "case-gallery");
  const bar = element("div", "gallery-heading");
  bar.append(element("h2", null, "Galería"));
  const track = element("div", "gallery-track");
  track.tabIndex = 0;
  track.setAttribute("aria-label", "Imágenes del proyecto");
  const controls = element("div", "gallery-controls");
  const previous = button("Anterior");
  const next = button("Siguiente");
  controls.append(previous, next);
  bar.append(controls);
  const slides = items.map(([id, caption]) => {
    const figure = element("figure");
    figure.append(picture(id, caption, true), element("figcaption", null, caption));
    return figure;
  });
  track.append(...slides);
  block.append(bar, track);
  function state() {
    const last = track.scrollWidth - track.clientWidth;
    previous.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft >= last - 4;
  }
  function move(direction) {
    const visible = slides.reduce((best, slide, index) => Math.abs(slide.offsetLeft - track.scrollLeft) <
      Math.abs(slides[best].offsetLeft - track.scrollLeft) ? index : best, 0);
    const index = Math.min(slides.length-1, Math.max(0,visible+direction));
    track.scrollTo({ left: slides[index].offsetLeft, behavior: motion.matches ? "instant" : "smooth" });
  }
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("scroll", state, { passive: true });
  requestAnimationFrame(state);
  return block;
}

function metadata(item, meta) {
  const list = element("dl", "case-data");
  for (const [label, value] of [
    ["Tipo de proyecto", meta.type], ["Año", meta.year], ["Categoría", item.category]
  ]) {
    const row = element("div");
    row.append(element("dt", null, label), element("dd", null, value));
    list.append(row);
  }
  const toolbox = element("div", "meta-toolbox");
  const tools = element("dd");
  tools.append(tags(meta.tags));
  toolbox.append(element("dt", null, "Herramientas"), tools);
  list.append(toolbox);
  return list;
}

function caseStory(item, meta) {
  const narrative = element("div", "case-story");
  for (const [title, text] of [["El desafío", meta.challenge], ["Mi aporte", item.role], ["La solución", meta.solution], ["Resultado", meta.result]]) {
    if (!text) continue;
    const section = element("section", "case-text");
    section.append(element("h2", null, title), element("p", null, text));
    narrative.append(section);
  }
  return narrative;
}

function caseNavigation(item) {
  const nav = element("nav", "case-nav");
  nav.setAttribute("aria-label", "Más proyectos");
  const parentId = item.id === "fea" ? "puente-grua" : item.id;
  const index = journeyOrder.indexOf(parentId);
  const previous = byId.get(parentId === item.id ? journeyOrder.at(index - 1) : parentId);
  const next = byId.get(journeyOrder[(index + 1) % journeyOrder.length]);
  for (const [label, project] of [["Proyecto anterior", previous], ["Proyecto siguiente", next]]) {
    const link = anchor(null, caseURL(project.id), "case-next");
    link.append(element("span", "technical", label), element("strong", null, project.title));
    nav.append(link);
  }
  return nav;
}

function showCase(item) {
  const meta = caseData[item.id];
  const shell = element("div", "wrap case-shell");
  const header = element("header", "case-header");
  const chapter = chapterLink(item.id)?.closest("article");
  const back = anchor("Volver al recorrido", "./#" + (chapter?.id ?? "proyectos"), "text-cta");
  back.dataset.returnTo = item.id;
  const title = element("h1", null, item.title);
  title.tabIndex = -1;
  header.append(back, element("p", "technical eyebrow", item.category), title, element("p", "case-intro", item.summary));

  const overview = element("section", "case-overview");
  overview.append(element("h2", null, "Resumen"), element("p", null, item.intro), metadata(item, meta));
  if (item.url) {
    const live = anchor(item.link, item.url, "action primary");
    live.target = "_blank";
    live.rel = "noopener";
    overview.append(live);
  }
  const stage = element("div", "case-visual");
  stage.append(projectVisual(item, {
    compare: compareVisual,
    schedule: (_, callback) => requestAnimationFrame(callback),
    registerCleanup: cleanup => disposeCase.push(cleanup)
  }));
  const hasModel = Boolean(stage.querySelector(".model-stage"));
  caseView.classList.toggle("has-integrated-model", hasModel);
  if (hasModel) {
    const lead = element("div", "case-model-lead");
    lead.append(header, stage);
    shell.append(lead, overview);
  } else {
    const start = element("div", "case-top");
    start.append(stage, overview);
    shell.append(header, start);
  }
  shell.append(caseStory(item, meta));
  if (meta.gallery) shell.append(gallery(meta.gallery));
  shell.append(caseNavigation(item));
  caseView.replaceChildren(shell);
  return title;
}

function route({ focus = false, returnLink } = {}) {
  const id = new URLSearchParams(location.search).get("proyecto");
  const item = byId.get(id);
  if ((item?.id ?? null) === currentCase && !focus) {
    if (!item && location.hash) {
      requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }));
    }
    return;
  }
  if (item && currentCase !== item.id) {
    disposeCase.splice(0).forEach(dispose => dispose());
    currentCase = item.id;
    home.hidden = true;
    caseView.hidden = false;
    const heading = showCase(item);
    document.title = item.title + " — Daniel Fendyk";
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focus) heading.focus({ preventScroll: true });
  } else if (!item) {
    disposeCase.splice(0).forEach(dispose => dispose());
    currentCase = null;
    caseView.replaceChildren();
    caseView.hidden = true;
    home.hidden = false;
    document.title = "Daniel Fendyk — Portafolio de ingeniería";
    if (returnLink) {
      returnLink.closest("article").scrollIntoView({ behavior: "instant" });
      returnLink.focus({ preventScroll: true });
    } else if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
}

let pendingTransition;
let navigation = 0;
function presentRoute(projectId) {
  const serial = ++navigation;
  pendingTransition?.skipTransition();
  document.querySelectorAll(".shared-preview").forEach(node => node.classList.remove("shared-preview"));
  const trailLink = chapterLink(projectId);
  const entering = new URLSearchParams(location.search).get("proyecto") === projectId;
  const apply = () => route({ focus: true, returnLink: entering ? null : trailLink });
  if (!trailLink || motion.matches || !document.startViewTransition) {
    apply();
    return;
  }
  const media = ".model-stage, .compare-stage, .solar-plot, .plate-stage, .photo-scene img";
  const image = trailLink.closest("article").querySelector(media);
  const visual = () => caseView.querySelector(media);
  const from = entering ? image : visual();
  const bounds = from?.getBoundingClientRect();
  if (!bounds || !bounds.height || bounds.bottom <= 0 || bounds.top >= innerHeight) {
    apply();
    return;
  }
  from.classList.add("shared-preview");
  let to;
  const transition = document.startViewTransition(() => {
    if (serial !== navigation) return;
    from.classList.remove("shared-preview");
    apply();
    to = entering ? visual() : image;
    to?.classList.add("shared-preview");
  });
  pendingTransition = transition;
  transition.ready.catch(() => {});
  transition.finished.then(() => {
    if (serial === navigation) {
      to?.classList.remove("shared-preview");
      pendingTransition = null;
    }
  });
}

function openURL(destination, link) {
  const origin = link.dataset.case;
  const returning = link.dataset.returnTo;
  if (origin) history.replaceState({ ...history.state, restoreCase: origin }, "");
  history.pushState({ originCase: origin, restoreCase: returning }, "", destination.href);
  presentRoute(origin || returning);
}

renderJourney(projects, { compare: compareVisual });

const typing = document.querySelector("#typing-role");
const roleLine = typing.closest(".pocket-typing");
const roleText = roleLine.querySelector(".sr-only").textContent;
const roles = roleText.split(" · ");
let roleIndex = 0;
let roleLength = roles[0].length;
let deletingRole = true;
let typingTimer;
let roleVisible = false;

function typeRole() {
  const role = roles[roleIndex];
  roleLength += deletingRole ? -1 : 1;
  typing.textContent = role.slice(0, roleLength);
  let delay = deletingRole ? 30 : 57;
  if (!roleLength) {
    roleIndex = (roleIndex + 1) % roles.length;
    deletingRole = false;
    delay = 290;
  } else if (roleLength === role.length) {
    deletingRole = true;
    delay = 2000;
  }
  typingTimer = window.setTimeout(typeRole, delay);
}

function syncRoleTyping() {
  clearTimeout(typingTimer);
  if (motion.matches) {
    typing.textContent = roleText;
    roleIndex = 0;
    roleLength = roles[0].length;
    deletingRole = true;
    return;
  }
  if (typing.textContent === roleText) typing.textContent = roles[0];
  if (roleVisible && !document.hidden) {
    typingTimer = window.setTimeout(typeRole, roleLength === roles[roleIndex].length ? 2100 : 57);
  }
}

new IntersectionObserver(([entry]) => {
  roleVisible = entry.isIntersecting;
  syncRoleTyping();
}).observe(roleLine);
motion.addEventListener("change", syncRoleTyping);
document.addEventListener("visibilitychange", syncRoleTyping);
syncRoleTyping();

const header = document.querySelector(".masthead");
const menu = document.querySelector(".menu-toggle");
const theme = document.querySelector(".theme-toggle");

function setMenu(open) {
  header.classList.toggle("menu-open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
function setTheme(appearance) {
  const dark = appearance === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]').content = dark ? "#120d1d" : "#ffffff";
  theme.setAttribute("aria-pressed", String(dark));
  theme.setAttribute("aria-label", dark ? "Activar modo claro" : "Activar modo oscuro");
}
setTheme(document.documentElement.dataset.theme);
theme.addEventListener("click", () => {
  const updated = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(updated);
  try { localStorage.setItem("theme", updated); } catch { }
});

document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (!link) return;
  if (link.closest(".primary-nav")) setMenu(false);
  if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
  const destination = new URL(link.href);
  if (destination.origin !== location.origin || destination.pathname !== location.pathname) return;
  if (destination.searchParams.has("proyecto") || currentCase) {
    event.preventDefault();
    openURL(destination, link);
  }
});
window.addEventListener("popstate", () => presentRoute(history.state?.originCase || history.state?.restoreCase));
route();
mountPocketWatch();

if (location.origin === "https://danifendyk.github.io" && location.pathname.startsWith("/portafolio-daniel/")) {
  const visitCount = document.querySelector(".visit-count");
  visitCount.addEventListener("load", () => { visitCount.hidden = false; }, { once: true });
  // The first recorded page load displays 3,239. Local previews do not contribute to the public total.
  visitCount.src = "https://hits.sh/danifendyk.github.io/portafolio-daniel/visitas.svg?extraCount=3238&label=Visitas&style=flat-square&labelColor=322345&color=49355e";
}

function renderSkillCards(grid, groups) {
  for (const group of groups) {
    const card = element("section", "skill-card");
    card.append(element("h3", null, group.name));
    const list = element("ul", "skill-list");
    for (const [code, name, context] of group.tools) {
      const row = element("li", "skill-item");
      const icon = element("span", "skill-icon technical", code);
      icon.setAttribute("aria-hidden", "true");
      const info = element("div", "skill-copy");
      const bar = element("span", "skill-bar");
      bar.setAttribute("aria-hidden", "true");
      info.append(element("strong", null, name), element("span", null, context), bar);
      row.append(icon, info);
      list.append(row);
    }
    card.append(list);
    grid.append(card);
  }
}

renderSkillCards(document.querySelector("#skill-grid"), toolkit);
renderSkillCards(document.querySelector("#standards-grid"), standards);

document.querySelector("#copyright-year").textContent = new Date().getFullYear();

if (!motion.matches && matchMedia("(pointer: fine)").matches) {
  const ring = document.querySelector(".cursor-ring");
  let pointerFrame = 0;
  let pointer;
  window.addEventListener("pointermove", event => {
    pointer = event;
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      ring.style.transform = "translate3d(" + pointer.clientX + "px," + pointer.clientY + "px,0)";
      ring.classList.add("is-visible");
      ring.classList.toggle("is-active", Boolean(pointer.target.closest?.("button, a")));
    });
  }, { passive: true });
  document.addEventListener("pointerleave", () => ring.classList.remove("is-visible"));
}

document.querySelectorAll(".skill-card, .process-line li, .collab-tile").forEach(node => reveal?.observe(node));

