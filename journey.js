import { mountNetworkOrbit } from "./network-orbit.js?v=20261207-33";
import { drawSolarPlot, monthAt } from "./solar-plot.js?v=20261208-47";
import { createScrollGuide, narration } from "./scroll-scenes.js?v=20261208-49";

const cabinetPalette = [
  [.77,.80,.81], [.51,.56,.59], [.13,.17,.19], [.79,.84,.85],
  [.94,.95,.91], [.14,.42,.69], [.76,.20,.13], [.96,.75,.17],
  [.36,.65,.25], [.80,.41,.20], [.35,.39,.40], [.32,.60,.53],
  [.64,.69,.70]
];
const conveyorPalette = [
  [.69,.77,.81], [.89,.51,.30], [.41,.67,.85],
  [.24,.28,.33], [.58,.67,.73], [.79,.84,.84]
];
const reducerPalette = [
  [.51,.70,.85], [.95,.67,.40], [.86,.53,.32], [.77,.83,.87]
];

const stories = [
  {
    id: "fea", nav: "Puente grúa de 30 t", type: "comparison", related: "puente-grua", featured: true,
    heading: "Del bastidor al mapa de tensiones",
    intro: "En el puente grúa de 30 t trabajé en el modelo del carro transversal y en seguir el recorrido de las cargas hasta sus apoyos. El mapa permite ubicar dónde aparecen las concentraciones de tensión."
  },
  {
    id: "cinta", nav: "Cinta transportadora", type: "model", featured: true,
    heading: "Una estructura para mover material",
    intro: "En la cinta transportadora trabajé en la cadena cinemática, el tambor y la estructura portante. El conjunto ayuda a ubicar los tramos y apoyos que entran en el cálculo.",
    work: "Usé criterios ASME para ejes, ASTM A36 y A53 para materiales, AWS para soldaduras y DIN 22101 como referencia del diseño de la cinta.",
    palette: conveyorPalette,
    variants: [
      {
        label: "Estación motriz", file: "cinta-ensamble", poster: "modelo-cinta-motriz",
        pose: {
          yaw: 1.08, pitch: .54,
          focus: { point: [.455, -.006, .026], anchor: [.28, .41], scale: 10 }
        },
        caption: "Detalle de la transmisión y la plataforma de la estación motriz."
      },
      {
        label: "Cinta completa", file: "cinta-ensamble", poster: "modelo-cinta-ensamble",
        pose: { yaw: 1.06, pitch: .54 },
        caption: "El ensamble reúne las estaciones motriz y de retorno, los rodillos y la estructura de apoyo."
      },
      {
        label: "Estación tensora", file: "estacion-tensora", poster: "modelo-cinta",
        pose: { yaw: .9, pitch: .52 },
        caption: "Detalle del tambor y del bastidor de la estación tensora."
      }
    ]
  },
  {
    id: "riego", nav: "Riego automático", type: "plate", featured: true,
    heading: "Una bomba que responde al suelo",
    intro: "Diseñé la lógica de un sistema de riego con PLC. La bomba responde a la humedad medida y el circuito permite comprobar qué pasa cuando falta agua.",
    work: "Preparé los planos de mando y potencia y el simulador donde se pueden probar las condiciones de arranque y corte."
  },
  {
    id: "intercambiador", nav: "Intercambiador", type: "model",
    heading: "Del balance térmico al ensamble",
    intro: "En el intercambiador de carcasa y tubos pasé de la memoria térmica a un conjunto que se puede inspeccionar por sus componentes y conexiones.",
    work: "Desarrollé el cálculo térmico y trabajé en el ensamble paramétrico en Inventor, con reglas iLogic para modelar piezas del conjunto.",
    variants: [
      {
        label: "Detalle interior", file: "intercambiador-interior", poster: "modelo-intercambiador-detalle",
        edgeView: true,
        pose: {
          yaw: .88, pitch: .37,
          focus: { point: [.483, 0, 0], anchor: [.16, .65], scale: 6.3 }
        },
        caption: "La placa tubular sujeta el haz de 40 tubos. Los deflectores guían el flujo por la carcasa."
      },
      {
        label: "Haz completo", file: "intercambiador-interior", poster: "modelo-intercambiador-interior",
        pose: { yaw: 1.05, pitch: .43 },
        caption: "El haz de 40 tubos atraviesa los deflectores y se fija entre las dos placas tubulares."
      },
      {
        label: "Ensamble completo", file: "intercambiador", poster: "modelo-intercambiador",
        pose: { yaw: 1.15, pitch: .49 },
        caption: "La carcasa rodea el haz de tubos. Los cabezales y las conexiones completan el conjunto."
      }
    ]
  },
  {
    id: "mecanismos", nav: "Caja reductora", type: "model",
    heading: "Por dentro de la reductora",
    palette: reducerPalette,
    drive: { shafts: 0, gears: [{ group: 1, teeth: 20 }, { group: 2, teeth: 40 }] },
    variants: [
      {
        label: "Transmisión interior", file: "reductora-interior", poster: "modelo-reductora-interior",
        pose: { yaw: 1.12, pitch: .51 }
      }
    ],
    caption: "El piñón de 20 dientes engrana con la rueda de 40. Cuatro rodamientos sostienen los dos ejes."
  },
  { id: "iso", nav: "Ajustes ISO 286", type: "fit", heading: "Entender el ajuste entre eje y agujero" },
  {
    id: "tablero-aea", nav: "Tablero AEA", type: "cabinet",
    heading: "Del cálculo al tablero",
    intro: "Desarrollé una herramienta para predimensionar tableros según criterios AEA. La vista DIN reúne las protecciones elegidas y permite revisar cómo se organizan antes de pasar al plano."
  },
  { id: "montaje", nav: "Montaje de tableros", type: "drawing", heading: "Del multifilar al montaje" },
  {
    id: "redes", nav: "Proyecto de Redes", label: "Redes de distribución", type: "network",
    heading: "Diseñar y verificar una red de distribución",
    intro: "Trabajé en un proyecto académico de media y baja tensión. El trazado, los conductores y las protecciones se revisaron junto con la verificación mecánica de tramos y apoyos.",
    work: "Preparé memorias y esquemas, simulé cortocircuitos en ETAP y trabajé con CLiMT en las verificaciones de la línea."
  },
  {
    id: "solar", nav: "Energía solar", type: "solar",
    heading: "Un año de producción solar",
    intro: "Modelé una instalación fotovoltaica en PVsyst para estimar la producción a lo largo del año. Los gráficos del informe permiten comparar los meses y ver cuánto influyen las pérdidas en el rendimiento."
  },
  {
    id: "erp", nav: "Gestión operativa", type: "management",
    heading: "Digitalizar el trabajo de planta",
    intro: "Desarrollé una herramienta web para registrar asistencias, cargas de combustible y partes de trabajo junto con la producción, el inventario y el mantenimiento.",
    work: "Diseñé un tablero administrativo y una vista móvil orientada a las tareas del personal operativo."
  },
  {
    id: "arquitectura", nav: "Parador cerrado", type: "parador",
    heading: "Del exterior a la estructura",
    intro: "Reconstruí en 3D un parador de dos niveles a partir de sus planos. El recorrido abre el edificio por capas para mostrar cómo se organizan los espacios y la estructura."
  },
  { id: "satelite", nav: "Análisis satelital", type: "satellite", heading: "Seguir el vigor del maíz por satélite" }
];

export const journeyOrder = stories.map(story => story.related ?? story.id);

function make(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text) item.textContent = text;
  return item;
}

function pic(name, alt) {
  const img = make("img");
  img.src = "media/" + name + ".webp";
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  return img;
}

function button(label, className) {
  const item = make("button", className, label);
  item.type = "button";
  return item;
}

function mobileModelPreview(figure, title, registerCleanup) {
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const open = button("Ampliar modelo", "chapter-ficha model-expand");
  const dialog = make("dialog", "model-dialog");
  dialog.setAttribute("aria-label", title);
  const header = make("header", "model-dialog-header");
  const close = button("Cerrar", "chapter-ficha");
  close.autofocus = true;
  header.append(make("h2", null, title), close);
  dialog.append(header);
  const placeholder = make("div");

  function restore() {
    if (!placeholder.isConnected) {
      dialog.remove();
      return;
    }
    placeholder.replaceWith(figure);
    dialog.remove();
    open.focus({ preventScroll: true });
  }

  open.addEventListener("click", () => {
    placeholder.style.height = figure.getBoundingClientRect().height + "px";
    figure.replaceWith(placeholder);
    dialog.append(figure);
    document.body.append(dialog);
    dialog.showModal();
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", restore);
  registerCleanup?.(() => {
    if (dialog.open) dialog.close();
    restore();
  });
  figure.append(open);
}

function switchOptions(options, callback, label) {
  const controls = make("div", "scene-options");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", label);
  const items = options.map((option, index) => {
    const control = button(option.label);
    control.setAttribute("aria-pressed", String(index === 0));
    control.addEventListener("click", async () => {
      if (control.getAttribute("aria-pressed") === "true" || controls.getAttribute("aria-busy") === "true") return;
      controls.setAttribute("aria-busy", "true");
      try {
        const done = await callback(option, index);
        if (done === false) return;
        for (const item of items) item.setAttribute("aria-pressed", String(item === control));
      } finally {
        controls.removeAttribute("aria-busy");
      }
    });
    return control;
  });
  controls.append(...items);
  return controls;
}

function solarFigure(guide, registerCleanup) {
  const figure = make("figure", "scene solar-scene");
  const details = make("div", "solar-metrics");
  for (const [number, unit, label] of [
    ["129,65", "MWh", "Energía neta anual simulada"], ["80,19", "%", "Rendimiento anual (PR)"]
  ]) {
    const group = make("div");
    const value = make("strong", null, number + " ");
    value.append(make("small", null, unit));
    group.append(value, make("span", null, label));
    details.append(group);
  }
  const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto",
    "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  // E_Grid, EArray and PR from the PVsyst monthly balance (MWh, MWh, %).
  const grid = [12.47, 10.63, 11.66, 10.05, 9.56, 8.28, 9, 11.21, 11.53, 11.01, 11.82, 12.43];
  const array = [12.74, 10.86, 11.92, 10.27, 9.75, 9.38, 9.80, 11.46, 11.78, 12.32, 12.07, 12.70];
  const pr = [78.5, 79.5, 80.4, 82.5, 84.8, 77.2, 80.7, 84, 82.7, 73.8, 80.4, 79.2];
  const energyTicks = [6, 8, 10, 12, 14];
  const charts = [
    { label: "Producción", title: "Energía entregada a red", unit: "MWh", values: grid, ticks: energyTicks },
    { label: "Pérdidas", title: "Del campo solar a la red", unit: "MWh", values: grid, secondary: array, ticks: energyTicks,
      legend: ["Energía a red", "Salida del campo"] },
    { label: "Rendimiento", title: "Rendimiento mensual", unit: "%", values: pr, reference: 80.19,
      ticks: [70, 75, 80, 85, 90], legend: ["PR mensual", "PR anual · 80,19 %"] }
  ];
  const plot = make("div", "solar-plot");
  const head = make("div", "solar-plot-head");
  const chartTitle = make("h4");
  const unit = make("span");
  const focus = make("output", "solar-focus");
  const focusMonth = make("span");
  const focusValue = make("strong");
  const legend = make("div", "solar-legend");
  const canvas = make("canvas", "solar-curve");
  canvas.setAttribute("aria-hidden", "true");
  focus.setAttribute("aria-live", "off");
  focus.append(focusMonth, focusValue);
  const label = make("div");
  label.append(chartTitle, unit);
  head.append(label, focus);
  plot.append(head, canvas, legend);
  const reader = make("div", "solar-reader");
  const monthLabel = make("label", null, "Mes");
  const monthSelect = make("select");
  const placeholder = make("option", null, "Elegir mes");
  placeholder.value = "";
  monthSelect.append(placeholder);
  months.forEach((month, i) => {
    const option = make("option", null, month);
    option.value = String(i);
    monthSelect.append(option);
  });
  monthLabel.append(monthSelect);
  reader.append(monthLabel);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const last = months.length - 1;
  const energy = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const percentage = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let chart = charts[0], cursor = last, selected = null, hovered = null, animation = 0;
  function paint() {
    const pin = selected ?? hovered;
    const index = pin ?? Math.floor(cursor);
    const value = chart.reference === undefined ? energy.format(chart.values[index]) : percentage.format(chart.values[index]);
    const reading = chart.secondary
      ? energy.format(chart.secondary[index] - chart.values[index]) + " MWh"
      : value + " " + chart.unit;
    const month = chart.secondary ? "Diferencia · " + months[index] : months[index];
    if (focusMonth.textContent !== month) focusMonth.textContent = month;
    if (focusValue.textContent !== reading) focusValue.textContent = reading;
    drawSolarPlot(canvas, chart, months, cursor, pin);
  }
  function stopDraw() {
    cancelAnimationFrame(animation);
    animation = 0;
  }
  function playDraw() {
    stopDraw();
    cursor = reduced.matches ? last : last * .12;
    paint();
    if (reduced.matches) return;
    const started = performance.now();
    function frame(now) {
      const progress = Math.min(1, Math.max(0, (now - started) / 1150));
      cursor = last * (.12 + .88 * progress * (2 - progress));
      paint();
      animation = progress < 1 ? requestAnimationFrame(frame) : 0;
    }
    animation = requestAnimationFrame(frame);
  }
  function readMonth(index) {
    guide?.pause();
    stopDraw();
    focus.setAttribute("aria-live", index === null ? "off" : "polite");
    selected = index;
    hovered = null;
    cursor = last;
    monthSelect.value = index === null ? "" : String(index);
    paint();
  }
  monthSelect.addEventListener("change", () => readMonth(monthSelect.value === "" ? null : Number(monthSelect.value)));
  canvas.addEventListener("click", event => readMonth(monthAt(canvas, event.clientX, months.length)));
  canvas.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || selected !== null || cursor < last) return;
    const index = monthAt(canvas, event.clientX, months.length);
    if (hovered === index) return;
    hovered = index;
    paint();
  });
  canvas.addEventListener("pointerleave", () => {
    if (hovered === null) return;
    hovered = null;
    paint();
  });
  function show(option) {
    chart = option;
    chartTitle.textContent = chart.title;
    unit.textContent = chart.unit;
    legend.hidden = !chart.legend;
    legend.replaceChildren(...(chart.legend ?? []).map((entry, i) => make("span",
      i === 1 && chart.reference !== undefined ? "solar-reference" : null, entry)));
  }
  const controls = switchOptions(charts, option => {
    guide?.pause();
    focus.setAttribute("aria-live", "off");
    show(option);
    if (selected === null) playDraw();
    else paint();
  }, "Curvas de la simulación");
  show(charts[0]);
  figure.append(details, controls, plot, reader, make("figcaption", null, "Datos mensuales de la simulación en PVsyst."));
  guide?.attach(state => {
    if (!state) {
      stopDraw();
      cursor = last;
      paint();
      return;
    }
    const next = charts[state.index];
    const changed = next !== chart;
    focus.setAttribute("aria-live", "off");
    selected = hovered = null;
    monthSelect.value = "";
    if (changed) {
      show(next);
      [...controls.children].forEach((control, i) => control.setAttribute("aria-pressed", String(i === state.index)));
    }
    if (!state.automatic && changed) playDraw();
    else {
      stopDraw();
      cursor = state.automatic ? last * Math.min(1, .07 + state.progress) : last;
      paint();
    }
  });
  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  registerCleanup?.(() => {
    stopDraw();
    resize.disconnect();
    theme.disconnect();
  });
  return figure;
}

function modelScene(project, story, schedule, registerCleanup, guide) {
  const figure = make("figure", "scene integrated-model");
  const modelStage = make("div", "model-stage");
  const startClosed = story.type === "cabinet" && Boolean(guide);
  const poster = make("img");
  poster.loading = "lazy";
  poster.decoding = "async";
  const canvas = make("canvas");
  canvas.tabIndex = 0;
  canvas.hidden = true;
  canvas.setAttribute("aria-label", "Modelo 3D de " + project.title + ". Arrastrá o usá las flechas para girarlo.");
  const toolBar = make("div", "model-tools");
  toolBar.hidden = true;
  const edges = button("Aristas");
  edges.setAttribute("aria-pressed", "false");
  edges.dataset.modelEdges = "";
  const center = button("Centrar");
  center.dataset.modelReset = "";
  const smaller = button("−");
  smaller.dataset.modelZoomOut = "";
  smaller.setAttribute("aria-label", "Alejar modelo");
  const larger = button("+");
  larger.dataset.modelZoomIn = "";
  larger.setAttribute("aria-label", "Acercar modelo");
  toolBar.append(edges, smaller, larger, center);
  if (story.drive) {
    const drive = button("Girar engranajes");
    drive.dataset.modelDrive = "";
    toolBar.append(drive);
  }
  const hint = make("span", "model-hint technical", "Arrastrá para girar");
  hint.hidden = true;
  const status = make("p", "scene-status");
  status.setAttribute("role", "status");
  const isCabinet = story.type === "cabinet";
  const variants = isCabinet ? [
    { label: "Principal · TP", file: "aea-tp", poster: "modelo-tablero-aea", closed: "modelo-tablero-cerrado" },
    { label: "Seccional · TS1", file: "aea-ts", poster: "modelo-tablero-seccional", closed: "modelo-tablero-seccional-cerrado" }
  ] : story.variants;
  const note = make("figcaption", null, isCabinet
    ? "Reconstrucción 3D de un tablero de ejemplo a partir de la distribución DIN de la herramienta AEA."
    : variants[0].caption ?? story.caption);
  let variant = variants[0];
  let doorOpen = !startClosed;
  let doorAmount = Number(doorOpen);
  let viewer;
  let viewerPromise;
  let changing = false;
  let disposed = false;
  let controls;
  let door;
  let guidedView = null;
  const markers = [];
  const overview = button("Vista general", "inspection-back");
  overview.hidden = true;
  let inspected = null;
  function inspect(marker) {
    inspected = marker;
    viewer?.inspect(marker);
    overview.hidden = !marker;
    for (const item of markers) item.button.setAttribute("aria-pressed", String(item === marker));
    if (isCabinet) note.textContent = marker?.description ??
      "Reconstrucción 3D de un tablero de ejemplo a partir de la distribución DIN de la herramienta AEA.";
  }
  function positionMarkers() {
    const main = variant === variants[0];
    const points = main ? [[-101, 31, 126], [-101, 31, -37], [0, 4, -246]]
      : [[-126, 31, 154], [-145, 31, 10], [0, 4, -276]];
    markers.forEach((item, i) => { item.point = points[i]; });
  }
  if (isCabinet) {
    for (const [label, description] of [
      ["Cabecera", "La cabecera ocupa el riel superior. Desde acá se lee la distribución hacia los demás circuitos."],
      ["Protecciones", "Las protecciones de salida están agrupadas sobre el segundo riel DIN."],
      ["Borneras", "Las borneras inferiores reúnen las conexiones de neutro y de protección."]
    ]) {
      const pin = button(null, "inspection-pin");
      pin.hidden = true;
      pin.dataset.label = label;
      pin.setAttribute("aria-label", "Ver detalle de " + label.toLowerCase());
      pin.setAttribute("aria-pressed", "false");
      const marker = { button: pin, description };
      markers.push(marker);
      pin.addEventListener("click", () => { guide?.pause(); inspect(inspected === marker ? null : marker); });
    }
    positionMarkers();
    overview.addEventListener("click", () => { guide?.pause(); inspect(null); center.focus(); });
    center.addEventListener("click", () => inspect(null));
  }
  registerCleanup?.(() => {
    disposed = true;
    viewerPromise?.then(viewer => viewer?.destroy());
  });

  const url = option => "media/" + option.file + (isCabinet ? "-animado" : "") + ".bin";

  function updatePoster() {
    let image = variant.poster;
    let alt = variant.label + " · " + project.title;
    if (isCabinet) {
      if (!doorOpen) image = variant.closed;
      alt += doorOpen ? ", abierto" : ", cerrado";
    }
    const source = "media/" + image + ".webp";
    if (poster.getAttribute("src") !== source) poster.src = source;
    poster.alt = alt;
    modelStage.classList.toggle("has-close-view", Boolean(variant.pose?.focus));
    modelStage.classList.toggle("has-edge-view", Boolean(variant.edgeView));
  }
  updatePoster();
  canvas.addEventListener("webglcontextlost", updatePoster);

  function ensureViewer() {
    if (disposed) return Promise.resolve(null);
    if (!viewerPromise) {
      status.textContent = "Cargando modelo 3D…";
      viewerPromise = import("./crane.js?v=20261208-50").then(({ mountModel }) => mountModel(figure, {
        source: url(variant),
        motionSource: variant.motions,
        palette: isCabinet ? cabinetPalette : story.palette,
        pose: isCabinet ? { yaw: 1.18, pitch: .24 } : variant.pose ?? story.pose,
        autoFrame: true,
        animate: !isCabinet && !story.drive,
        articulated: isCabinet,
        drive: story.drive,
        markers,
        opening: doorAmount
      })).then(result => {
        viewer = result;
        if (viewer && inspected) inspect(inspected);
        viewer?.setDoor(doorAmount);
        status.textContent = viewer ? "" : "Vista estática del modelo.";
        return viewer;
      }).catch(() => {
        canvas.hidden = toolBar.hidden = hint.hidden = true;
        poster.hidden = false;
        status.textContent = "Vista estática del modelo.";
        return null;
      });
    }
    return viewerPromise;
  }

  function updateCabinetControls() {
    if (!door) return;
    door.textContent = doorOpen ? "Cerrar puerta" : "Abrir puerta";
    variants.forEach((value, i) => controls.children[i].setAttribute("aria-pressed", String(value === variant)));
  }

  function moveDoor(amount, animate = false) {
    if (amount === doorAmount) return;
    doorAmount = amount;
    const open = amount >= .5;
    if (doorOpen !== open) {
      doorOpen = open;
      if (!open && inspected) inspect(null);
      updateCabinetControls();
      if (!viewer) updatePoster();
    }
    viewer?.setDoor(amount, animate);
  }

  async function select(option, cinematic = false) {
    if (changing || option === variant) return false;
    changing = true;
    try {
      await ensureViewer();
      await viewer?.select(url(option), option.pose, option.motions);
      if (disposed) return false;
      variant = option;
      if (isCabinet) positionMarkers();
      else note.textContent = option.caption ?? story.caption;
      updateCabinetControls();
      updatePoster();
      if (viewer && cinematic && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        canvas.animate([{ opacity: .22, transform: "scale(.985)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 420, easing: "cubic-bezier(.2,.7,.25,1)" });
      }
      if (viewer) status.textContent = "";
      return true;
    } catch {
      status.textContent = "No se pudo cargar esta vista. Podés volver a intentarlo.";
      return false;
    } finally {
      changing = false;
      if (guidedView) queueMicrotask(showGuidedView);
    }
  }

  function showGuidedView() {
    if (changing || !guidedView) return;
    const { index, progress, automatic } = guidedView;
    guidedView = null;
    const option = variants[index === 4 ? 1 : 0];
    const phase = index === 1 ? Math.min(1, progress * 1.55) : Number(index > 1);
    const amount = phase * phase * (3 - 2 * phase);
    moveDoor(amount, !automatic);
    const marker = index >= 1 && index <= 3 && amount > .94 ? markers[index - 1] : null;
    if (inspected !== marker && viewer) inspect(marker);
    else if (!viewer) inspected = marker;
    if (option !== variant) select(option, true);
  }

  if (variants.length > 1 || isCabinet) {
    controls = switchOptions(variants, option => {
      guide?.pause();
      if (isCabinet) inspect(null);
      return select(option);
    }, isCabinet ? "Tipo de tablero" : "Modelos 3D");
    if (isCabinet) {
      door = button(null, "door-control");
      door.addEventListener("click", async () => {
        guide?.pause();
        await ensureViewer();
        moveDoor(Number(!doorOpen), true);
      });
      controls.append(door);
      updateCabinetControls();
    }
  }
  modelStage.append(poster, canvas);
  if (isCabinet) {
    modelStage.append(...markers.map(marker => marker.button));
    toolBar.append(overview);
  }
  const actions = make("div", "model-actions");
  actions.append(hint, toolBar);
  figure.append(modelStage, actions);
  if (controls) figure.append(controls);
  figure.append(status, note);
  mobileModelPreview(figure, project.title, registerCleanup);
  schedule(modelStage, ensureViewer);
  if (guide && isCabinet) {
    toolBar.addEventListener("click", () => guide.pause());
    let touchStart;
    modelStage.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") {
        touchStart = [event.clientX, event.clientY];
      } else {
        guide.pause();
      }
    });
    modelStage.addEventListener("pointermove", event => {
      if (!touchStart || event.pointerType !== "touch") return;
      const dx = Math.abs(event.clientX - touchStart[0]);
      if (dx > 8 && dx > Math.abs(event.clientY - touchStart[1])) guide.pause();
    });
    for (const end of ["pointerup", "pointercancel"]) {
      modelStage.addEventListener(end, () => { touchStart = null; });
    }
    modelStage.addEventListener("keydown", event => {
      if (event.key.startsWith("Arrow") || ["+", "-", "=", "Enter", " "].includes(event.key)) guide.pause();
    });
    guide.attach(state => {
      guidedView = state;
      showGuidedView();
    });
  }
  return figure;
}

function networkFigure(project, registerCleanup) {
  const figure = make("figure", "scene network-scene");
  const stage = make("div", "model-stage network-stage");
  const canvas = make("canvas");
  canvas.hidden = true;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Vista nocturna de la red eléctrica. Arrastrá o usá las flechas para girarla. Con la barra espaciadora podés iniciar o detener el giro.");
  stage.append(pic(project.image, project.alt), canvas);
  figure.append(stage);
  mobileModelPreview(figure, project.title, registerCleanup);
  const cleanup = mountNetworkOrbit(figure);
  registerCleanup?.(cleanup);
  return figure;
}

function reportFigure(views, label, expandLabel, plated = false) {
  const figure = make("figure", "scene drawing-scene");
  const stage = make("div", plated ? "drawing-stage plate-stage" : "drawing-stage");
  const surface = plated ? make("div", "technical-plate") : stage;
  if (plated) stage.append(surface);
  const detail = make("div", "drawing-detail");
  const caption = make("figcaption");
  const expand = make("a", "drawing-expand", expandLabel);
  expand.target = "_blank";
  expand.rel = "noopener";
  function show(view, image) {
    stage.toggleAttribute("data-custom-view", Boolean(view.content));
    let artwork = image;
    if (image && view.mobile) {
      artwork = make("picture");
      const source = make("source");
      source.media = "(max-width: 760px)";
      source.srcset = "media/" + view.mobile + ".webp";
      artwork.append(source, image);
    }
    surface.replaceChildren(view.content ?? artwork);
    caption.textContent = view.caption;
    expand.hidden = !image;
    if (!image) {
      expand.removeAttribute("href");
      return;
    }
    if (plated) {
      const fit = () => {
        if (surface.contains(image) && image.naturalWidth) {
          surface.style.setProperty("--plate-ratio", String(image.naturalWidth / image.naturalHeight));
        }
      };
      fit();
      image.addEventListener("load", fit);
    }
    expand.href = image.src;
    expand.setAttribute("aria-label", "Ampliar " + view.label.toLowerCase() + " en otra pestaña");
  }
  if (views.length > 1) {
    figure.append(switchOptions(views, async view => {
      const image = view.content ? null : pic(view.file, view.alt);
      if (image) {
        image.loading = "eager";
        try {
          await image.decode();
        } catch {
          return false;
        }
      }
      show(view, image);
    }, label));
  }
  const firstView = views[0];
  show(firstView, firstView.content ? null : pic(firstView.file, firstView.alt));
  if (plated) {
    const actions = make("div", "plate-actions");
    const frontal = button("Vista frontal", "drawing-expand");
    frontal.setAttribute("aria-pressed", "false");
    frontal.addEventListener("click", () => {
      const flat = stage.toggleAttribute("data-flat");
      frontal.setAttribute("aria-pressed", String(flat));
    });
    actions.append(frontal, expand);
    detail.append(caption, actions);
  } else detail.append(caption, expand);
  figure.append(stage, detail);
  return figure;
}

function drawingFigure(project) {
  return reportFigure([
    { label: "Cableado", file: project.image, alt: project.alt,
      caption: "Lámina W01 · Cableado interno del tablero seccional TS2." },
    { label: "Detalle de entrada", file: "ts2-entrada",
      alt: "Interruptor general, diferencial y barra de neutro del tablero TS2",
      caption: "Detalle de W01 · Interruptor general, diferencial y barra de neutro." },
    { label: "Montaje DIN", file: "ts2-montaje-din",
      alt: "Disposición de las protecciones y borneras del tablero TS2 sobre tres rieles DIN",
      caption: "Lámina E04 · Disposición interior del TS2 sobre riel DIN." }
  ], "Vistas de la documentación del TS2", "Ampliar lámina", true);
}

function spectralMaps() {
  const pair = make("div", "satellite-index-pair");
  const number = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 1 });
  for (const [key, label, min, max] of [
    ["ndre", "Clorofila", 0, 7],
    ["ndmi", "Señal de agua", -2, 6]
  ]) {
    const code = key.toUpperCase();
    const plot = make("div", "satellite-index-plot");
    const heading = make("h4", null, label);
    heading.append(make("span", "technical", code));
    const map = pic("satelite-" + key, "Mapa " + code + " del pivote de maíz, con valores menores en el sector norte.");
    const scale = make("div", "satellite-index-scale");
    scale.setAttribute("role", "img");
    scale.setAttribute("aria-label", "Escala " + code + " de " + number.format(min / 10) + " a " + number.format(max / 10));
    const ticks = make("div", "satellite-index-ticks technical");
    for (let tick = max; tick >= min; tick--) ticks.append(make("span", null, number.format(tick / 10)));
    const legend = make("div", "satellite-index-gradient");
    legend.dataset.index = key;
    scale.append(legend, ticks);
    plot.append(heading, map, scale);
    pair.append(plot);
  }
  return pair;
}

function satelliteFigure(project) {
  const figure = reportFigure([
    { label: "Clorofila y agua", content: spectralMaps(),
      caption: "Escena Sentinel-2 del 23 de febrero de 2026. Informe, pág. 5." },
    { label: "Secuencia y curva", file: project.image, alt: project.alt,
      caption: "Seis fechas Sentinel-2 y evolución del NDVI del pivote. Informe, pág. 2." },
    { label: "Evolución NDVI", file: "satelite-evolucion-ndvi",
      alt: "Serie temporal del NDVI con un máximo alrededor de febrero de 2026 y una banda de variación espacial",
      caption: "La línea muestra el promedio del pivote. La banda va del percentil 10 al 90." },
    { label: "Zonas de campo", file: "satelite-zonas",
      alt: "Imagen satelital con cinco puntos numerados y zonas de menor vigor persistente",
      caption: "Mapa de las zonas prioritarias para recorrer en campo. Informe, pág. 3." }
  ], "Figuras del informe satelital", "Ampliar imagen");
  figure.classList.add("satellite-report");
  return figure;
}

const fitExamples = [
  { label: "Con juego", key: "juego", code: "H8/g6", hole: [0, 54], shaft: [-34, -12] },
  { label: "Transición", key: "transicion", code: "H7/k6", hole: [0, 35], shaft: [3, 25] },
  { label: "Interferencia", key: "interferencia", code: "H7/p6", hole: [0, 35], shaft: [37, 59] }
];

const signedMicrons = values => values.map(value => value > 0 ? "+" + value : String(value).replace("-", "−")).join(" a ") + " µm";

function fitFigure() {
  const figure = make("figure", "scene iso-preview");
  const header = make("div", "iso-preview-header");
  header.append(make("strong", null, "Vista de la calculadora"), make("span", "technical", "Ø 100 mm"));
  const media = make("div", "iso-preview-media");
  const pages = [{ label: "Corte", key: "corte" }, { label: "Bandas", key: "bandas" }];
  const images = pages.map(({ key }) => {
    const image = pic("iso-juego-" + key, "");
    image.className = "iso-panel-" + key;
    return image;
  });
  media.append(...images);
  media.dataset.view = pages[0].key;

  const readout = make("dl", "iso-preview-readout");
  readout.setAttribute("aria-live", "polite");
  const code = make("dd");
  const difference = make("dd");
  for (const [label, value] of [["Ajuste", code], ["Diámetro del agujero − diámetro del eje", difference]]) {
    const item = make("div");
    item.append(make("dt", null, label), value);
    readout.append(item);
  }

  function display({ key, code: designation, label, hole, shaft }) {
    code.textContent = designation;
    difference.textContent = signedMicrons([hole[0] - shaft[1], hole[1] - shaft[0]]);
    images[0].alt = "Corte longitudinal del acoplamiento " + designation + ". Ajuste " + label.toLowerCase() + ".";
    images[1].alt = "Desviaciones desde el diámetro nominal. Agujero " + signedMicrons(hole) + ". Eje " + signedMicrons(shaft) + ".";
    images.forEach((image, index) => {
      image.src = "media/iso-" + key + "-" + pages[index].key + ".webp";
    });
  }

  display(fitExamples[0]);
  const examples = switchOptions(fitExamples, display, "Comparar tipos de ajuste");
  const views = switchOptions(pages, page => { media.dataset.view = page.key; }, "Elegir gráfico");
  views.classList.add("iso-preview-views");
  figure.append(header, examples, views, media, readout,
    make("figcaption", null, "Los valores negativos indican apriete. El corte amplifica las diferencias para que se vean."));
  return figure;
}

function paradorFigure(guide, schedule) {
  const views = narration.arquitectura.steps;
  const figure = make("figure", "scene parador-scene");
  const frame = make("div", "parador-frame");
  frame.setAttribute("role", "img");
  let current = 0;
  let reveal = 1;
  const layers = views.map(view => {
    const layer = make("div", "parador-layer");
    const image = pic(view.image, "");
    image.addEventListener("load", () => {
      layer.classList.add("is-loaded");
      cutLayers();
    }, { once: true });
    if (image.complete && image.naturalWidth) layer.classList.add("is-loaded");
    layer.append(image);
    frame.append(layer);
    return layer;
  });
  const caption = make("figcaption");

  function cutLayers() {
    // Each render occupies a separate strip so its transparent areas never reveal the layer below.
    const cuts = [114];
    layers.slice(1).forEach((layer, offset) => {
      const position = offset + 1;
      const available = cuts[offset] === 114 && layer.classList.contains("is-loaded");
      cuts.push(available ? (position < current ? 114 : position === current ? 114 * reveal : 0) : 0);
    });
    cuts.push(0);
    layers.forEach((layer, index) => {
      const top = cuts[index + 1], bottom = cuts[index];
      layer.style.clipPath = "polygon(0 " + (top - 14) + "%,100% " + top +
        "%,100% " + bottom + "%,0 " + (bottom - 14) + "%)";
    });
  }

  function display(index, progress = 1) {
    const amount = Math.max(0, Math.min(1, (progress - .08) / .72));
    current = index;
    reveal = amount * amount * (3 - 2 * amount);
    cutLayers();
    if (figure.dataset.view !== views[index].image) {
      figure.dataset.view = views[index].image;
      frame.setAttribute("aria-label", views[index].alt);
      caption.textContent = views[index].alt;
    }
  }

  display(0);
  schedule(frame, () => {
    for (const image of frame.querySelectorAll("img")) image.loading = "eager";
  });
  figure.append(frame);
  if (guide) {
    guide.attach(state => {
      if (state) display(state.index, state.automatic ? state.progress : 1);
    });
  } else {
    const options = views.map((view, index) => ({ label: view.control, index }));
    figure.append(switchOptions(options, ({ index }) => display(index), "Vistas del parador"));
  }
  figure.append(caption);
  return figure;
}

export function projectVisual(project, { compare, schedule, registerCleanup, guide }) {
  const story = project.id === "puente-grua" ? {
    type: "model", variants: [{ label: "Carro transversal", file: "carro-30t", poster: "modelo-puente-grua" }],
    pose: { yaw: .78, pitch: .48 }, caption: "Modelo 3D del bastidor del carro transversal de 30 t."
  } : stories.find(item => item.id === project.id);
  if (story?.type === "solar") return solarFigure(guide, registerCleanup);
  if (story?.type === "network") return networkFigure(project, registerCleanup);
  if (story?.type === "drawing") return drawingFigure(project);
  if (story?.type === "plate") return reportFigure([
    { label: project.title, file: project.image, alt: project.alt,
      caption: "Distribución de potencia, mando de 24 V, PLC y borneras de campo." }
  ], project.title, "Ampliar vista", true);
  if (story?.type === "management") {
    const figure = reportFigure([{
      label: "Panel de Carlitos", file: project.image, mobile: "gestion-carlitos-movil", alt: project.alt,
      caption: "Vista ilustrativa del panel de gestión con datos de ejemplo."
    }], project.title, "Ampliar panel", true);
    figure.classList.add("management-preview");
    return figure;
  }
  if (story?.type === "satellite") return satelliteFigure(project);
  if (story?.type === "fit") return fitFigure();
  if (story?.type === "parador") return paradorFigure(guide, schedule);
  if (story?.type === "cabinet" || story?.type === "model") {
    return modelScene(project, story, schedule, registerCleanup, guide);
  }
  if (story?.type === "comparison") {
    const { figure, slider, setTensions } = compare("carro-geometria", "carro-von-mises", ["Geometría", "Tensiones"],
      "Modelo global refinado del carro transversal de 30 t · Autodesk Inventor Nastran.");
    if (guide) {
      slider.addEventListener("input", () => guide.pause());
      guide.attach(state => {
        if (!state) return;
        const comparison = state.automatic ? 100 * Math.min(1, state.progress * 1.55) : 52;
        setTensions(Math.round([0, comparison, 100][state.index]));
      });
    }
    return figure;
  }
  const figure = make("figure", "scene photo-scene");
  figure.append(pic(project.image, project.alt));
  return figure;
}

export function renderJourney(projects, { compare }) {
  const host = document.querySelector(".chapters");
  const featured = document.querySelector(".journey-featured");
  const featuredList = featured.querySelector("ul");
  const picker = document.querySelector("#chapter-picker");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stacked = window.matchMedia("(max-width: 960px)");
  const eligible = window.matchMedia("(min-height: 620px) and (prefers-reduced-motion: no-preference), (max-width: 960px) and (min-height: 480px) and (prefers-reduced-motion: no-preference)");
  const callbacks = new Map();
  const lazy = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      lazy.unobserve(entry.target);
      callbacks.get(entry.target)?.();
      callbacks.delete(entry.target);
    }
  }, { rootMargin: "125px" }) : null;

  const schedule = (node, callback) => {
    if (!lazy) {
      callback();
      return;
    }
    callbacks.set(node, callback);
    lazy.observe(node);
  };

  const byId = new Map(projects.map(project => [project.id, project]));
  const chapters = [];
  const guides = [];
  for (const story of stories) {
    const project = byId.get(story.id);
    if (!project) continue;
    const article = make("article", "chapter");
    const directions = narration[story.id];
    article.id = "historia-" + story.id;
    const copy = make("div", "chapter-copy");
    const heading = make("h3", null, story.heading);
    heading.id = article.id + "-titulo";
    article.setAttribute("aria-labelledby", heading.id);
    const intro = make("p", "chapter-intro", story.intro ?? project.intro);
    const caseLink = (item, label) => {
      const link = make("a", "chapter-ficha", label);
      link.href = "./?proyecto=" + encodeURIComponent(item.id);
      link.dataset.case = item.id;
      return link;
    };
    copy.append(make("p", "chapter-label", "PROYECTO · " + (story.label ?? story.nav)), heading, intro);
    const details = make("div", "chapter-details");
    if (!directions) {
      const role = make("div", "chapter-role");
      role.append(make("h4", null, "Mi aporte"), make("p", null, story.work ?? project.role));
      details.append(role);
    }
    const actions = make("div", "chapter-actions");
    actions.append(caseLink(project, story.related ? "Ver análisis de tensiones" : "Ver ficha"));
    if (story.related) actions.append(caseLink(byId.get(story.related), "Ver el carro 3D"));
    if (project.url && !story.related) {
      const link = make("a", "chapter-link", project.link);
      link.href = project.url;
      link.target = "_blank";
      link.rel = "noopener";
      actions.append(link);
    }
    if (directions) {
      copy.append(actions);
      article.classList.add("guided-chapter");
      article.dataset.side = directions.side;
      copy.classList.add("guided-header");
      const body = make("div", "guided-body");
      const stage = make("div", "guided-stage");
      const panel = make("div", "guided-panel");
      const caption = make("div", "guided-caption");
      const detail = make("span");
      const meter = make("span", "guided-meter");
      meter.setAttribute("aria-hidden", "true");
      const resume = button("Retomar el recorrido", "guided-resume");
      resume.hidden = true;
      caption.append(detail, meter, resume);
      const track = make("div", "guided-track");
      const steps = directions.steps.map(item => {
        const step = make("section", "guided-step");
        const marker = make("span", "guided-marker");
        marker.setAttribute("aria-hidden", "true");
        step.append(marker, make("h4", null, item.title), make("p", null, item.text));
        return step;
      });
      track.append(...steps);
      const sceneButtons = make("div", "guided-choices");
      sceneButtons.setAttribute("role", "group");
      sceneButtons.setAttribute("aria-label", "Elegir una escena de " + story.nav);
      const choices = directions.steps.map((item, i) => {
        const choice = button(item.control);
        choice.setAttribute("aria-controls", article.id + "-escena-" + (i + 1));
        steps[i].id = article.id + "-escena-" + (i + 1);
        return choice;
      });
      sceneButtons.append(...choices);
      const guide = createScrollGuide(stage, steps, {
        detail, meter, resume, eligible, choices, stacked
      });
      const visual = projectVisual(project, { compare, schedule, guide });
      if (story.type === "solar") {
        const metrics = visual.querySelector(".solar-metrics");
        const placeMetrics = () => {
          if (stacked.matches && eligible.matches) actions.before(metrics);
          else visual.prepend(metrics);
        };
        stacked.addEventListener("change", placeMetrics);
        eligible.addEventListener("change", placeMetrics);
        placeMetrics();
      }
      panel.classList.toggle("guided-panel-model", visual.classList.contains("integrated-model"));
      panel.append(sceneButtons, caption, visual);
      stage.append(panel);
      body.append(stage, track);
      article.append(copy, body);
      copy.dataset.revealSide = directions.side === "left" ? "right" : "left";
      panel.dataset.revealSide = directions.side;
      guides.push(guide);
    } else {
      const presentation = make("div", "chapter-visual");
      presentation.append(projectVisual(project, { compare, schedule }));
      details.append(actions);
      article.classList.add("chapter-with-visual");
      article.append(copy, presentation, details);
      const side = chapters.length % 2 ? "left" : "right";
      copy.dataset.revealSide = side === "left" ? "right" : "left";
      presentation.dataset.revealSide = side;
    }
    const option = make("option", null, story.nav);
    option.value = article.id;
    picker.append(option);
    if (story.featured) {
      const link = make("a", null, story.nav);
      link.href = "#" + article.id;
      const item = make("li");
      item.append(link);
      featuredList.append(item);
    }
    chapters.push(article);
  }
  host.append(...chapters);
  featured.hidden = false;
  picker.parentElement.hidden = false;
  picker.addEventListener("change", () => {
    if (picker.value) location.hash = picker.value;
  });
  if (lazy && !reduceMotion.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (reduceMotion.matches) continue;
        const narrow = window.innerWidth < 760;
        const distance = entry.target.dataset.revealSide === "left" ? -36 : 36;
        const transform = narrow ? `translate(${distance * .4}px, 16px)` : `translateX(${distance}px)`;
        entry.target.animate([{ opacity: .18, transform },
          { opacity: 1, transform: "translate(0,0)" }], { duration: 680, easing: "cubic-bezier(.22,.62,.27,1)" });
      }
    }, { threshold: .15 });
    host.querySelectorAll("[data-reveal-side]").forEach(node => reveal.observe(node));
  }

  const progress = document.querySelector(".read-progress");
  let frame = 0;
  let active = -1;
  function update() {
    frame = 0;
    const next = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top < window.innerHeight * .48);
    if (next !== active) {
      picker.value = next >= 0 ? chapters[next].id : "";
      active = next;
    }
    const pageHeight = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty("--read-progress-offset", 100 * (1 - Math.min(1, window.scrollY / Math.max(1, pageHeight))));
    guides.forEach(guide => guide.update());
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });
  update();
}

