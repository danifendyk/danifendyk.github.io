export const caseData = {
  "puente-grua": {
    type: "Proyecto académico grupal", year: "2026", cover: "carro-portada", tags: ["Inventor", "Cálculo estructural", "CMAA"],
    challenge: "Dimensionar el bastidor del carro transversal y entender cómo se transmiten las cargas desde el mecanismo de izaje hasta los apoyos.",
    solution: "Modelamos el bastidor y su despiece en Inventor. Contrasté las verificaciones de vigas y componentes con la geometría y el recorrido de las cargas.",
    result: "El modelo 3D y la presentación permiten recorrer el bastidor, ubicar los cortes y vincular cada zona con sus verificaciones.",
    gallery: [["carro-geometria", "Geometría del carro transversal"], ["carro-von-mises", "Distribución de tensiones del bastidor"]]
  },
  "tablero-aea": {
    type: "Herramienta propia", year: "2026", cover: "aea-gabinete", tags: ["AEA 90364", "Diseño eléctrico", "Aplicación web"],
    challenge: "Convertir los datos de una instalación en una configuración preliminar de tablero que se pueda revisar y comparar.",
    solution: "Desarrollé la carga de circuitos, los cálculos eléctricos y la distribución de dispositivos en la vista DIN. Reconstruí en 3D dos configuraciones representativas para explicar la diferencia entre un tablero principal y uno seccional.",
    result: "La herramienta reúne cuadro de cargas, caída de tensión, cortocircuito, balance de fases y esquemas en un mismo flujo de revisión.",
    gallery: [["aea-gabinete", "Reconstrucción 3D del tablero principal"], ["aea", "Identidad visual de la herramienta Tablero AEA"]]
  },
  "solar": {
    type: "Estudio energético", year: "2026", tags: ["PVsyst", "Mathcad Prime", "Fotovoltaica"],
    challenge: "Estimar la generación de una instalación fotovoltaica para una finca y entender cómo varían la producción y las pérdidas durante el año.",
    solution: "Preparé la memoria, modelé el sistema en PVsyst y revisé el balance mensual y el rendimiento de la variante.",
    result: "La variante simulada produjo 129,65 MWh netos al año, con una relación de rendimiento anual (PR) de 80,19 %.",
    gallery: [["pvsyst-produccion", "Producción mensual normalizada · Informe original de PVsyst"], ["pvsyst-pr", "Rendimiento mensual · Informe original de PVsyst"]]
  },
  "fea": {
    type: "Estudio estructural académico", year: "2026", tags: ["Inventor Nastran", "FEA", "Malla"],
    challenge: "Identificar zonas de mayor tensión y comprobar cómo cambia la lectura del modelo cuando se refina la malla cerca de uniones.",
    solution: "Preparé los casos de carga y comparé la geometría con los resultados de von Mises. Revisé el efecto del refinamiento en puntos de concentración.",
    result: "El comparador vincula las zonas del bastidor con los resultados del caso simulado.",
    gallery: [["carro-geometria", "Geometría del modelo"], ["carro-von-mises", "Mapa de tensiones de von Mises"]]
  },
  "intercambiador": {
    type: "Proyecto académico grupal", year: "2026", tags: ["Inventor", "iLogic", "Cálculo térmico"],
    challenge: "Dimensionar un intercambiador y representar la relación entre carcasa, placas, tubos y deflectores.",
    solution: "Trabajé en la memoria térmica y en el ensamble paramétrico. Usé reglas iLogic para generar y organizar componentes repetitivos.",
    result: "El ensamble exportado permite inspeccionar las conexiones y la disposición general del equipo."
  },
  "erp": {
    type: "Aplicación de gestión operativa", year: "2026", tags: ["Next.js", "Supabase", "Gestión"],
    challenge: "Reunir registros de planta, mantenimiento, inventario y laboratorio en un flujo que pueda usar el personal operativo.",
    solution: "Implementé vistas por rol y formularios de registro. El tablero administrativo permite revisar el estado de las operaciones y la vista móvil facilita cargar tareas.",
    result: "La vista de ejemplo reúne asistencias, consumo de combustible y partes de trabajo para mostrar cómo se consultan los registros operativos."
  },
  "redes": {
    type: "Proyecto académico", year: "2026", tags: ["ETAP", "CLiMT", "Redes BT/MT"],
    challenge: "Coordinar el dimensionamiento eléctrico de una red de distribución con los requisitos mecánicos de tramos y apoyos.",
    solution: "Modelé la red, preparé esquemas y memorias, y revisé casos de cortocircuito y protecciones con ETAP. Trabajé con CLiMT para los tramos de la línea.",
    result: "Documenté las verificaciones eléctricas y mecánicas de los escenarios analizados."
  },
  "montaje": {
    type: "Documentación eléctrica", year: "2026", tags: ["AutoCAD", "Multifilar", "AEA"],
    challenge: "Hacer legible la relación entre los circuitos, las protecciones y los tableros seccionales.",
    solution: "Organicé los esquemas multifilares y los detalles de conexión por tablero, con referencias para interpretar el montaje."
  },
  "cinta": {
    type: "Proyecto académico grupal", year: "2026", tags: ["Inventor", "ASME", "ASTM", "DIN"],
    challenge: "Coordinar la cadena cinemática, el tambor y la estructura portante de una cinta transportadora.",
    solution: "Trabajé en modelos, planos y cálculos. Usé ASME para ejes, ASTM A36 y A53 para materiales, AWS para soldaduras y DIN 22101 como referencia de diseño.",
    result: "El ensamble completo permite seguir el recorrido entre los extremos de la cinta y ubicar los tramos, los rodillos y los apoyos."
  },
  "mecanismos": {
    type: "Diseño mecánico", year: "2026", tags: ["Inventor", "Ensamble", "Transmisión"],
    challenge: "Organizar la transmisión, sus ejes y los apoyos en el espacio de la carcasa.",
    solution: "Preparé el ensamble en Inventor para revisar la posición de los engranajes y la relación entre los ejes, los rodamientos y la carcasa."
  },
  "riego": {
    type: "Proyecto de automatización", year: "2026", tags: ["PLC", "CADe SIMU", "Simulación"],
    challenge: "Controlar una bomba a partir de la humedad del suelo y considerar la protección por falta de agua.",
    solution: "Desarrollé la lógica de control, los circuitos de mando y potencia y un simulador para ensayar sus estados.",
    result: "El simulador permite variar la humedad y comprobar el arranque, la retención y el corte de la bomba."
  },
  "iso": {
    type: "Herramienta propia", year: "2026", tags: ["ISO 286", "Tolerancias", "Aplicación web"],
    challenge: "Consultar las tolerancias y entender el ajuste entre un agujero y un eje a partir de su designación.",
    solution: "Construí una calculadora que muestra los límites dimensionales, el corte del acoplamiento y las bandas respecto de la medida nominal.",
    gallery: [["iso-calculadora", "Interfaz de la calculadora con el ejemplo H8/g6 para Ø 100 mm"]]
  },
  "arquitectura": {
    type: "Reconstrucción arquitectónica", year: "2026", tags: ["Three.js", "Modelado 3D", "Lectura de planos"],
    challenge: "Reunir en una vista los componentes que se leen por separado en plantas, cortes y planos de estructura.",
    solution: "Organicé el modelo por capas para comparar la envolvente, la planta y el sistema portante desde el mismo encuadre."
  },
  "satelite": {
    type: "Estudio geoespacial", year: "2026", tags: ["Sentinel-2", "NDVI", "Mapas"],
    challenge: "Localizar cambios de vigor vegetal entre períodos y orientar qué zonas conviene visitar en campo.",
    solution: "Preparé una serie de NDVI, evalué qué patrones se repetían entre fechas y marqué puntos para recorrer en campo.",
    gallery: [
      ["satelite-patron-informe", "Informe · Persistencia del menor vigor y comparación de fechas"],
      ["satelite-cobertura", "Distribución de la cobertura vegetal al 5 de noviembre de 2026"],
      ["satelite-clima", "Precipitación, demanda de agua estimada y temperatura regional"]
    ]
  }
};

export const toolkit = [
  { name: "Diseño, CAD y simulación", symbol: "CAD", tools: [
    ["IV", "Autodesk Inventor", "Modelado y ensambles"], ["NA", "Inventor Nastran", "Análisis estructural"],
    ["AC", "AutoCAD", "Planos eléctricos y mecánicos"], ["MC", "Mathcad Prime", "Memorias de cálculo"]
  ] },
  { name: "Electricidad y automatización", symbol: "PLC", tools: [
    ["ET", "ETAP", "Redes y cortocircuito"], ["CL", "CLiMT", "Cálculo mecánico de líneas"],
    ["PV", "PVsyst", "Simulación fotovoltaica"], ["PC", "PC WORX y CADe SIMU", "Lógica y simulación de control"]
  ] },
  { name: "Visualización y software", symbol: "3D", tools: [
    ["SU", "SketchUp", "Modelado arquitectónico"], ["TM", "Twinmotion", "Visualización y renders"],
    ["JS", "HTML, CSS y JavaScript", "Herramientas interactivas"], ["NX", "Next.js y Supabase", "Gestión operativa"]
  ] }
];

export const standards = [
  { name: "Sistemas de gestión", tools: [
    ["ISO", "ISO 9000", "Calidad"],
    ["ISO", "ISO 14000", "Gestión ambiental"],
    ["ISO", "ISO 45000", "Seguridad y salud ocupacional"],
    ["ISO", "ISO 50001", "Gestión de la energía"]
  ] },
  { name: "Diseño mecánico e izaje", tools: [
    ["CM", "CMAA 70 y ASME B30", "Puentes grúa e izaje"],
    ["ISO", "ISO 286", "Ajustes y tolerancias"],
    ["AS", "ASME y ASTM A36 / A53", "Ejes y materiales de cintas transportadoras"],
    ["DIN", "AWS y DIN 22101", "Soldaduras y diseño de cintas transportadoras"]
  ] },
  { name: "Electricidad y equipos petroleros", tools: [
    ["AEA", "AEA 90364", "Instalaciones eléctricas"],
    ["IEC", "IRAM e IEC", "Referencias para instalaciones y tableros"],
    ["API", "Estándares API", "Consulta para estudios de equipos de perforación"]
  ] }
];

