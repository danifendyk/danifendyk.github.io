export const projects = [
  {
    id: "puente-grua", category: "Mecánica y 3D", title: "Puente grúa de 30 t", image: "crane",
    alt: "Modelo tridimensional del bastidor del carro transversal",
    summary: "Bastidor del carro transversal, camino de cargas y cálculo estructural.",
    intro: "Proyecto académico grupal sobre el carro transversal de un puente grúa. La presentación permite recorrer el bastidor, ubicar secciones y consultar las verificaciones de sus componentes.",
    role: "Modelado y documentación del bastidor, análisis del camino de cargas y verificación de vigas y componentes del carro.",
    tools: "Autodesk Inventor, Mathcad Prime, CMAA y referencias ASME.",
    url: "https://danifendyk.github.io/puente-grua-30t/", link: "Abrir la presentación 3D"
  },
  {
    id: "tablero-aea", category: "Electricidad y energía", title: "Tablero AEA", image: "aea-gabinete",
    alt: "Reconstrucción 3D de un tablero eléctrico con la puerta abierta",
    summary: "Herramienta para calcular circuitos y revisar la distribución en el gabinete.",
    intro: "Aplicación web para predimensionar tableros eléctricos. Permite definir circuitos y comparar configuraciones con su cuadro de cargas, caída de tensión, poder de corte, balance de fases y vista frontal DIN.",
    role: "Desarrollo de la herramienta y de las pantallas de cálculo, representación de esquemas y revisión del expediente preliminar.",
    tools: "Aplicación web, AEA 90364 y criterios IEC 61439.",
    url: "https://github.com/danifendyk/tablero-aea-san-rafael", link: "Ver el repositorio"
  },
  {
    id: "solar", category: "Electricidad y energía", title: "Energía solar para una finca", image: "solar",
    alt: "Gráfico de generación fotovoltaica mensual, de aproximadamente 8 a 13 MWh",
    summary: "Predimensionado fotovoltaico y simulación de la producción mensual.",
    intro: "Estudio de generación solar a partir del recurso disponible y la configuración del campo fotovoltaico. La simulación permitió estimar la producción mensual y anual.",
    role: "Preparación de la memoria de cálculo y simulación de una variante en PVsyst. El gráfico muestra la energía neta obtenida en ese escenario.",
    tools: "PVsyst y Mathcad Prime."
  },
  {
    id: "fea", category: "Mecánica y 3D", title: "Análisis por elementos finitos", image: "carro-von-mises",
    alt: "Resultados de tensiones sobre la geometría del carro transversal",
    summary: "Resultados de simulación y refinamiento de malla en componentes estructurales.",
    intro: "Estudio estructural del bastidor del carro transversal. El comparador vincula la geometría con el mapa de tensiones del modelo. El trabajo también incluyó análisis locales de encuentros entre componentes.",
    role: "Preparación de casos de carga, estudio del refinamiento de malla y lectura de concentraciones de tensión. También trabajé con simulaciones de la estructura de una cinta transportadora.",
    tools: "Inventor Nastran, tensiones de von Mises y refinamiento de malla.",
    visual: "fea",
    url: "https://danifendyk.github.io/puente-grua-30t/", link: "Consultar el caso del puente grúa"
  },
  {
    id: "intercambiador", category: "Mecánica y 3D", title: "Intercambiador de carcasa y tubos", image: "modelo-intercambiador-interior",
    alt: "Vista del haz tubular, los deflectores y las placas del intercambiador",
    summary: "Cálculo térmico y modelado del conjunto en Inventor.",
    intro: "Proyecto académico grupal de un intercambiador de carcasa y tubos. Modelé el conjunto como piezas y subconjuntos para documentar la carcasa, las placas tubulares, los tubos y los deflectores.",
    role: "Desarrollo de la memoria térmica y trabajo sobre el ensamble paramétrico, con reglas de iLogic para generar componentes.",
    tools: "Mathcad Prime, Excel, Autodesk Inventor e iLogic."
  },
  {
    id: "erp", category: "Automatización y software", title: "ERP para gestión operativa", image: "gestion-carlitos",
    alt: "Panel de Carlitos con datos ficticios. Asistencias de Carlitos, cinco de seis turnos registrados. Combustible de Carlitos, 128 litros en la semana. También se muestran los últimos registros de asistencia, combustible y partes de trabajo.",
    summary: "Plataforma web para obras, plantas, inventario, mantenimiento y laboratorio.",
    intro: "Desarrollé una plataforma para centralizar la gestión operativa de obras viales y plantas de asfalto. Tiene vistas para administración y personal operativo, con registros de producción, asistencia, combustible, materiales, mantenimiento y calidad.",
    role: "Diseño de los flujos de registro, del tablero administrativo y de la vista móvil. Incorporé seguimiento de averías, órdenes de trabajo y ensayos fuera de tolerancia.",
    tools: "Next.js, Supabase y modelado de flujos operativos.",
    visual: "erp"
  },
  {
    id: "redes", category: "Electricidad y energía", title: "Proyecto de Redes", image: "redes-noche",
    alt: "Vista nocturna del loteo con las calles y la plaza iluminadas, y las redes de media y baja tensión",
    summary: "Modelado y verificación de redes de distribución de media y baja tensión.",
    intro: "Proyecto académico de redes de distribución. El trabajo reúne el modelado eléctrico de la red, el dimensionamiento de conductores y las verificaciones de cortocircuito y protecciones.",
    role: "Preparación de esquemas y memorias de cálculo, simulaciones en ETAP y verificaciones mecánicas de tramos y apoyos con CLiMT.",
    tools: "ETAP, CLiMT, AutoCAD y Mathcad Prime."
  },
  {
    id: "montaje", category: "Electricidad y energía", title: "Diseño y montaje de tableros", image: "ts2-cableado",
    alt: "Cableado interno del tablero seccional TS2, con las protecciones y las borneras de salida",
    summary: "Planos multifilares y documentación de tableros seccionales.",
    intro: "Documentación de tableros e instalaciones interiores, desde el esquema de circuitos y protecciones hasta los detalles necesarios para interpretar el montaje.",
    role: "Dibujo en AutoCAD, revisión del multifilar, organización de los circuitos por tablero y definición de referencias para su montaje.",
    tools: "AutoCAD, esquemas multifilares y criterios AEA."
  },
  {
    id: "cinta", category: "Mecánica y 3D", title: "Cinta transportadora", image: "modelo-cinta-ensamble",
    alt: "Modelo de Inventor de la cinta transportadora completa, con sus estaciones y apoyos",
    summary: "Diseño de módulos, selección de transmisión y verificación del tambor.",
    intro: "Proyecto académico grupal de una cinta transportadora. Trabajé sobre el módulo intermedio, la cadena cinemática y la documentación del conjunto.",
    role: "Modelado y planos, cálculo de la transmisión y verificación del tambor y la estructura. La memoria incluye el criterio ASME para ejes, la selección de aceros ASTM A36 y A53, y criterios AWS para soldaduras.",
    tools: "Inventor, Mathcad Prime, ASME, ASTM A36 y A53, AWS y DIN 22101 como referencia de diseño."
  },
  {
    id: "mecanismos", category: "Mecánica y 3D", title: "Caja reductora", image: "modelo-reductora-interior",
    alt: "Vista 3D de los engranajes, ejes y rodamientos de la reductora",
    summary: "Transmisión de una etapa con relación 2:1.",
    intro: "El movimiento entra por el piñón y se transmite a la rueda. Por cada dos vueltas del eje de entrada, el de salida da una.",
    role: "Modelado y organización del ensamble de la caja, los engranajes, los ejes y sus apoyos.",
    tools: "Autodesk Inventor."
  },
  {
    id: "riego", category: "Automatización y software", title: "Riego automático con PLC", image: "plc-placa",
    alt: "Vista interior del tablero de riego con PLC y protecciones",
    summary: "Simulador de control por humedad del suelo y documentación del tablero.",
    intro: "Proyecto de automatización de una bomba de riego con control manual y automático. El simulador permite variar la humedad y observar cómo responde el circuito, incluida la condición de falta de agua.",
    role: "Desarrollo de la lógica de control y del simulador, junto con la documentación de los circuitos de mando y potencia.",
    tools: "PLC, CADe SIMU y simulación web.",
    url: "https://danifendyk.github.io/riego-automatico/", link: "Probar el simulador"
  },
  {
    id: "iso", category: "Automatización y software", title: "Calculadora de ajustes ISO 286", image: "iso-calculadora",
    alt: "Interfaz de la calculadora con parámetros, límites y un corte del acoplamiento",
    summary: "Consulta de tolerancias y comparación de ajustes para eje y agujero.",
    intro: "Herramienta web para consultar tolerancias dimensionales y comparar el ajuste entre un eje y un agujero a partir del diámetro nominal y la designación de cada tolerancia.",
    role: "Desarrollo de la calculadora y de la visualización para interpretar los límites dimensionales del ajuste.",
    tools: "ISO 286 y aplicación web.",
    url: "https://danifendyk.github.io/calculadora-ajustes-iso/", link: "Probar la calculadora"
  },
  {
    id: "arquitectura", category: "Visualización", title: "Parador cerrado", image: "parador-exterior",
    alt: "Vista exterior del parador, con fachada vidriada, deck y pérgola",
    summary: "Reconstrucción 3D a partir de planos de arquitectura y estructura.",
    intro: "El edificio tiene una planta principal y un nivel inferior. El modelo relaciona la distribución interior con la envolvente, la escalera y la estructura de apoyo.",
    role: "Preparación de la visualización por capas y apoyo en el cómputo, el presupuesto y la planificación.",
    tools: "Three.js y documentación técnica."
  },
  {
    id: "satelite", category: "Visualización", title: "Análisis satelital de una finca", image: "satelite-evolucion-informe",
    alt: "Página del informe con seis imágenes Sentinel-2 del pivote de maíz y el gráfico temporal de NDVI",
    summary: "Comparación temporal de imágenes y mapas de vigor vegetal.",
    intro: "Comparé imágenes Sentinel-2 de un pivote de maíz para seguir la cobertura vegetal a lo largo de la campaña y preparar una recorrida por las zonas de menor vigor.",
    role: "Preparación y comparación de imágenes, lectura del NDVI y delimitación de zonas para verificación en campo.",
    tools: "Sentinel-2, análisis geoespacial y NDVI."
  }
];
