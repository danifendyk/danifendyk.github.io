export const narration = {
  "tablero-aea": {
    side: "right",
    steps: [
      { control: "Gabinete", title: "El tablero principal", text: "El punto de partida es el cuadro de cargas. En la herramienta lo convierto en una propuesta de tablero que se pueda revisar por circuitos y protecciones." },
      { control: "Interior DIN", title: "Del gabinete al riel DIN", text: "Al abrir el tablero aparecen la cabecera, el diferencial selectivo y la protección contra sobretensiones. La vista DIN me sirve para comprobar cómo conviven en el gabinete." },
      { control: "Protecciones", title: "Las salidas por circuito", text: "En la segunda fila, cada protección ocupa un espacio en el riel DIN. Comparé esta distribución con el cuadro de cargas para revisar la correspondencia entre circuitos y aparatos." },
      { control: "Borneras", title: "Dónde termina el cableado", text: "En la parte inferior aparecen las conexiones de neutro y de protección. Su posición completa la lectura del tablero desde la cabecera hasta las salidas." },
      { control: "Seccional", title: "La lógica del seccional", text: "En el tablero seccional separé los circuitos en grupos con sus diferenciales. La separación ayuda a revisar cada grupo y su documentación." }
    ]
  },
  "fea": {
    side: "left",
    steps: [
      { control: "Geometría", title: "La geometría del bastidor", text: "El carro transversal del puente grúa de 30 t se puede leer como un conjunto de vigas, apoyos y uniones. Primero ubiqué por dónde se transmiten las cargas." },
      { control: "Comparación", title: "El mapa de tensiones", text: "El mapa de von Mises superpone los resultados al mismo modelo. Así pude localizar las concentraciones cerca de las uniones y cotejarlas con las verificaciones de cálculo." },
      { control: "Mapa completo", title: "La revisión de la malla", text: "Refiné la malla cerca de los encuentros para revisar cuánto cambiaban los resultados. Podés mover el deslizador para volver a comparar el bastidor y el mapa." }
    ]
  },
  "solar": {
    side: "right",
    steps: [
      { control: "Producción", title: "La producción mes a mes", text: "La energía entregada a red baja de 12,47 MWh en enero a 8,28 MWh en junio, el mes de menor producción. Después se recupera hasta llegar a 12,43 MWh en diciembre." },
      { control: "Pérdidas", title: "Del campo solar a la red", text: "El balance anual de PVsyst da 135,06 MWh a la salida del campo y 129,65 MWh entregados a red. La franja entre las dos curvas muestra esa diferencia mes a mes." },
      { control: "Rendimiento", title: "Cómo cambia el rendimiento", text: "La referencia del año es un PR de 80,19 %. En mayo el PR fue de 84,8 % y en octubre bajó a 73,8 %. La línea punteada permite comparar cada mes con el valor anual." }
    ]
  },
  "arquitectura": {
    side: "right",
    steps: [
      { control: "Exterior", title: "El parador desde afuera", image: "parador-exterior",
        alt: "Vista de la fachada vidriada, la cubierta y el deck con pérgola.",
        text: "La fachada vidriada recorre los dos niveles. El deck y la pérgola prolongan el espacio hacia el exterior." },
      { control: "Interior", title: "La planta bajo la cubierta", image: "parador-interior",
        alt: "Vista sin cubierta, con el salón, los recintos de servicio y el acceso a la escalera.",
        text: "Al retirar la cubierta aparecen el salón y los recintos de servicio. La escalera conecta la planta principal con el nivel inferior." },
      { control: "Estructura", title: "Vigas, columnas y losas", image: "parador-estructura",
        alt: "Vista de las vigas, columnas, losas y fundaciones del parador.",
        text: "Al aislar la estructura se distingue cómo apoyan las losas y dónde se vinculan las vigas, las columnas y la pérgola." }
    ]
  }
};

const clamp = value => Math.max(0, Math.min(1, value));

export function createScrollGuide(stage, steps, {
  detail, meter, resume, eligible, choices, stacked
}) {
  let updateScene;
  let modeManual = false;
  let previousStep = -1;
  let previousProgress = -1;
  let compactStep = 0;
  let mode;

  function setManual(manual) {
    modeManual = manual;
    stage.classList.toggle("is-manual", manual);
    resume.hidden = !manual || !eligible.matches;
    if (manual && eligible.matches) {
      detail.textContent = "Exploración manual";
    }
  }

  function highlight(index) {
    steps.forEach((step, i) => step.classList.toggle("is-current", index === i));
    choices.forEach((choice, i) => choice.setAttribute("aria-pressed", String(index === i)));
    if (mode && stacked.matches) {
      const choice = choices[index];
      const row = choice.parentElement;
      const bounds = row.getBoundingClientRect();
      const button = choice.getBoundingClientRect();
      // Move only the tabs, keeping the page's vertical scroll position intact.
      row.scrollLeft += Math.min(0, button.left - bounds.left) + Math.max(0, button.right - bounds.right);
    }
    if (!modeManual) detail.textContent = steps[index].querySelector("h4").textContent;
    previousStep = index;
    previousProgress = -1;
  }

  function choose(index, manual = false) {
    compactStep = index;
    setManual(manual);
    highlight(index);
    updateScene?.({ index, progress: 1, automatic: false });
  }

  function update() {
    const rect = stage.getBoundingClientRect();
    const viewport = window.innerHeight;
    if (!rect.width) return;
    const automatic = eligible.matches;
    if (mode !== automatic) {
      mode = automatic;
      stage.dataset.guidance = automatic ? "scroll" : "compact";
      if (!automatic) choose(Math.max(0, previousStep));
      else {
        setManual(false);
        previousStep = previousProgress = -1;
      }
    }
    if (!automatic || modeManual) return;
    if (rect.top > viewport * 1.2 || rect.bottom < -viewport * .2) return;

    // Keep the active explanation below the sticky visual on narrow screens.
    const line = stacked.matches ? Math.max(viewport * .55, Math.min(viewport - 24, rect.bottom + 28)) : viewport * .55;
    const bounds = steps.map(step => step.getBoundingClientRect());
    const index = Math.max(0, bounds.findLastIndex(box => box.top <= line));
    const progress = clamp((line - bounds[index].top) / Math.max(1, bounds[index].height));
    const stepsProgress = Math.round((index + progress) / steps.length * 100);
    meter.style.setProperty("--scene-progress", stepsProgress + "%");
    if (previousStep !== index) highlight(index);

    const sampled = Math.round(progress * 100);
    if (previousProgress === sampled) return;
    previousProgress = sampled;
    updateScene?.({ index, progress: sampled / 100, automatic: true });
  }

  choices.forEach((choice, index) => choice.addEventListener("click", () => choose(index, eligible.matches)));
  resume.addEventListener("click", () => {
    setManual(false);
    previousStep = previousProgress = -1;
    update();
    stage.tabIndex = -1;
    stage.focus({ preventScroll: true });
  });
  eligible.addEventListener("change", update);
  return {
    update,
    pause() {
      if (modeManual) return;
      setManual(true);
      updateScene?.(null);
    },
    attach(callback) {
      updateScene = callback;
      previousProgress = -1;
      if (mode === false) choose(compactStep);
      else update();
    }
  };
}

