const primaryPose = { yaw: .78, pitch: .48 };
const materials = [
  [.65, .73, .77], [.89, .51, .30], [.44, .65, .69],
  [.69, .72, .76], [.58, .67, .73], [.79, .84, .84]
];
const vertexShader = [
  "attribute vec3 position, normal, material;",
  "attribute float onDoor;",
  "attribute vec4 travel;",
  "uniform float separation;",
  "uniform vec3 assemblyCenter;",
  "uniform mat3 camera;",
  "uniform mat2 doorRotation;",
  "uniform vec2 hinge, framing;",
  "uniform vec2 scale;",
  "uniform float depth;",
  "varying vec3 faceNormal, faceColor;",
  "void main() {",
  "  vec3 posed = position;",
  "  posed += travel.xyz * smoothstep(travel.w, travel.w + 0.58, separation);",
  "  vec3 surfaceNormal = normal;",
  "  if (onDoor > 0.5) {",
  "    posed.xy = hinge + doorRotation * (posed.xy - hinge);",
  "    surfaceNormal.xy = doorRotation * surfaceNormal.xy;",
  "  }",
  "  posed.xy -= framing;",
  "  vec3 view = camera * posed - assemblyCenter;",
  "  gl_Position = vec4(view.xy * scale, -view.z * depth, 1.0);",
  "  faceNormal = camera * surfaceNormal;",
  "  faceColor = material;",
  "}"
].join("\n");
const fragmentShader = [
  "precision mediump float;",
  "varying vec3 faceNormal, faceColor;",
  "uniform float edges;",
  "void main() {",
  "  vec3 n = normalize(faceNormal);",
  "  float key = max(dot(n, normalize(vec3(-.5,.85,.9))), 0.0);",
  "  float fill = abs(n.x) * .14 + abs(n.y) * .12;",
  "  vec3 shaded = faceColor * (.38 + .53 * key + fill);",
  "  gl_FragColor = vec4(mix(shaded, vec3(.85,.90,.90), edges * .70), 1.0);",
  "}"
].join("\n");

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

function unpack(buffer) {
  const header = new DataView(buffer);
  const pointSize = header.getUint32(0, true);
  const triangleSize = header.getUint32(4, true);
  const groupSize = header.getUint32(8, true);
  if (12 + pointSize + triangleSize + groupSize !== buffer.byteLength ||
      pointSize % 12 || triangleSize !== groupSize * 6) throw new Error("Geometría CAD incompleta");
  return {
    points: new Float32Array(buffer, 12, pointSize / 4),
    triangles: new Uint16Array(buffer, 12 + pointSize, triangleSize / 2),
    groups: new Uint8Array(buffer, 12 + pointSize + triangleSize, groupSize)
  };
}

function geometry({ points, triangles, groups }, palette, articulated, parts) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  points.forEach((value, i) => {
    const axis = i % 3;
    min[axis] = Math.min(min[axis], value);
    max[axis] = Math.max(max[axis], value);
  });
  const center = max.map((value, i) => (value + min[i]) / 2);
  const halfBox = max.map((value, i) => value - center[i]);
  const radius = Math.hypot(...halfBox);
  const uniqueEdges = new Map();
  const faces = [];
  const outlines = [];
  const doorMin = [Infinity, Infinity];
  const doorMax = [-Infinity, -Infinity];

  function point(index) {
    return center.map((value, axis) => points[index * 3 + axis] - value);
  }
  function normalTo(a, b, c) {
    const [x, y, z] = b.map((value, axis) => value - a[axis]);
    const [p, q, r] = c.map((value, axis) => value - a[axis]);
    const cross = [y*r-z*q, z*p-x*r, x*q-y*p];
    const magnitude = Math.hypot(...cross) || 1;
    return cross.map(value => value / magnitude);
  }

  groups.forEach((group, face) => {
    const corners = triangles.subarray(face * 3, face * 3 + 3);
    const vertices = Array.from(corners, point);
    const normal = normalTo(...vertices);
    const moving = articulated ? group >> 7 : 0;
    const part = parts?.[group];
    const material = part?.color ?? palette[(articulated ? group & 0x7f : group) % palette.length];
    for (const vertex of vertices) {
      faces.push(...vertex, ...normal, ...material, moving);
      if (part) faces.push(...part.travel);
      if (moving) {
        for (const axis of [0, 1]) {
          doorMin[axis] = Math.min(doorMin[axis], vertex[axis]);
          doorMax[axis] = Math.max(doorMax[axis], vertex[axis]);
        }
      }
    }

    for (let k = 0; k < 3; k++) {
      const a = corners[k];
      const b = corners[(k + 1) % 3];
      const key = Math.min(a, b) + "/" + Math.max(a, b);
      const edge = uniqueEdges.get(key);
      if (!edge) {
        uniqueEdges.set(key, { a, b, normal, moving, part, boundary: true, sharp: false });
      } else {
        edge.boundary = false;
        edge.sharp ||= normal.reduce((dot, value, axis) => dot + value * edge.normal[axis], 0) < .88;
      }
    }
  });

  for (const edge of uniqueEdges.values()) {
    if (edge.boundary || edge.sharp) {
      for (const vertex of [point(edge.a), point(edge.b)]) {
        outlines.push(...vertex, ...edge.normal, ...palette[0], edge.moving);
        if (edge.part) outlines.push(...edge.part.travel);
      }
    }
  }
  const door = Number.isFinite(doorMin[0]) ? { min: doorMin, max: doorMax, hinge: [doorMin[0], doorMin[1] + 6] } : null;
  return { faces: new Float32Array(faces), outlines: new Float32Array(outlines),
    radius, halfBox, center, door, parts, stride: parts ? 14 : 10 };
}

function assemblyFraming(model, amount, axes) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const part of model.parts) {
    const t = Math.max(0, Math.min(1, (amount - part.travel[3]) / .58));
    const phase = t * t * (3 - 2 * t);
    const center = part.low.map((value, i) => (value + part.high[i]) / 2 - model.center[i] + part.travel[i] * phase);
    const half = part.high.map((value, i) => (value - part.low[i]) / 2);
    axes.forEach(([x, y, z], i) => {
      const position = x * center[0] + y * center[1] + z * center[2];
      const radius = Math.abs(x) * half[0] + Math.abs(y) * half[1] + Math.abs(z) * half[2];
      low[i] = Math.min(low[i], position - radius);
      high[i] = Math.max(high[i], position + radius);
    });
  }
  return {
    center: low.map((value, i) => (value + high[i]) / 2),
    extent: high.map((value, i) => (value - low[i]) / 2)
  };
}

function doorFraming(halfBox, { min, max, hinge }, cosine, sine) {
  const [x, y, z] = halfBox;
  const [hx, hy] = hinge;
  const low = [-x, -y];
  const high = [x, y];
  for (const px of [min[0], max[0]]) {
    for (const py of [min[1], max[1]]) {
      const dx = px - hx;
      const dy = py - hy;
      const corner = [hx + dx * cosine - dy * sine, hy + dx * sine + dy * cosine];
      corner.forEach((value, i) => {
        low[i] = Math.min(low[i], value);
        high[i] = Math.max(high[i], value);
      });
    }
  }
  return {
    center: high.map((value, axis) => (value + low[axis]) / 2),
    extent: [(high[0] - low[0]) / 2, (high[1] - low[1]) / 2, z]
  };
}

function upload(gl, data, stride) {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return { buffer, vertices: data.length / stride };
}

export async function mountModel(root, {
  source, motionSource, palette = materials, pose = primaryPose, animate = false, autoFrame = false, articulated = false, opening = 0, markers = []
}) {
  const canvas = root.querySelector("canvas");
  const poster = root.querySelector("img");
  const tools = root.querySelector(".model-tools");
  const hint = root.querySelector(".model-hint");
  const meshButton = root.querySelector("[data-model-edges], #mesh-toggle");
  const resetButton = root.querySelector("[data-model-reset], #reset-model");
  const zoomIn = root.querySelector("[data-model-zoom-in]");
  const zoomOut = root.querySelector("[data-model-zoom-out]");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;

  async function fetchAsset(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error("No se pudo cargar el modelo");
    return response;
  }

  async function load(path, motions) {
    const [buffer, parts] = await Promise.all([
      fetchAsset(path).then(response => response.arrayBuffer()),
      motions ? fetchAsset(motions).then(response => response.json()) : null
    ]);
    return geometry(unpack(buffer), palette, articulated, parts);
  }

  let model = await load(source, motionSource);
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentShader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

  gl.useProgram(program);
  const uniforms = Object.fromEntries(["camera", "scale", "depth", "edges", "doorRotation", "hinge", "framing", "separation", "assemblyCenter"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const attributes = ["position", "normal", "material", "onDoor"].map(name => gl.getAttribLocation(program, name));
  const travelAttribute = gl.getAttribLocation(program, "travel");
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  let solid = upload(gl, model.faces, model.stride);
  let outlines = upload(gl, model.outlines, model.stride);
  let modelSource = source;
  const cached = new Map([[source, model]]);

  let yaw = pose.yaw;
  let pitch = pose.pitch;
  let resetPose = pose;
  let zoom = 1;
  let showEdges = false;
  let drag = null;
  let frame = 0;
  let intro = 0;
  let doorAnimation = 0;
  let separation = 0;
  let inspection = null;
  let pan = [0, 0];
  let magnification = 1;
  let lastRender = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let destroyed = false;

  function draw(part, mode) {
    gl.bindBuffer(gl.ARRAY_BUFFER, part.buffer);
    attributes.forEach((location, index) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, index === 3 ? 1 : 3, gl.FLOAT, false, model.stride * 4, index * 12);
    });
    if (model.parts) {
      gl.enableVertexAttribArray(travelAttribute);
      gl.vertexAttribPointer(travelAttribute, 4, gl.FLOAT, false, model.stride * 4, 40);
    } else {
      gl.disableVertexAttribArray(travelAttribute);
      gl.vertexAttrib4f(travelAttribute, 0, 0, 0, 0);
    }
    gl.drawArrays(mode, 0, part.vertices);
  }

  function render() {
    const pixels = Math.min(window.devicePixelRatio || 1, 2);
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const width = Math.round(bounds.width * pixels);
    const height = Math.round(bounds.height * pixels);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const aspect = width / height;
    let cabinetCenter = [0, 0];
    let extent = model.halfBox;
    const assembly = model.parts && assemblyFraming(model, separation,
      [[-sy, cy, 0], [-cy*sp, -sy*sp, cp], [cy*cp, sy*cp, sp]]);
    if (assembly) extent = assembly.extent;
    gl.uniform3fv(uniforms.assemblyCenter, assembly ? assembly.center : [0, 0, 0]);
    gl.uniform1f(uniforms.separation, separation);
    if (model.door) {
      const angle = opening * Math.PI * .6;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const framing = doorFraming(extent, model.door, cosine, sine);
      cabinetCenter = framing.center;
      extent = framing.extent;
      gl.uniformMatrix2fv(uniforms.doorRotation, false, [cosine, sine, -sine, cosine]);
      gl.uniform2fv(uniforms.hinge, model.door.hinge);
      gl.uniform2fv(uniforms.framing, framing.center);
    }
    let scale = 1.08 / model.radius;
    if (autoFrame) {
      const [x, y, z] = extent;
      const horizontal = assembly ? x : Math.abs(sy)*x + Math.abs(cy)*y;
      const vertical = assembly ? y : Math.abs(cy*sp)*x + Math.abs(sy*sp)*y + Math.abs(cp)*z;
      scale = (assembly ? .93 : .85) * Math.min(Math.max(1, aspect) / Math.max(horizontal, 1e-8),
        1 / (Math.min(1, aspect) * Math.max(vertical, 1e-8)));
    }
    if (markers.length && model.door) {
      const project = point => {
        const x = point[0] - model.center[0] - cabinetCenter[0];
        const y = point[1] - model.center[1] - cabinetCenter[1];
        const z = point[2] - model.center[2];
        return [-sy*x + cy*y, -cy*sp*x - sy*sp*y + cp*z];
      };
      const target = inspection ? project(inspection.point) : [0, 0];
      const now = performance.now();
      const ease = reduceMotion.matches ? 1 : 1 - Math.exp(-Math.min(48, now - lastRender) / 80);
      lastRender = now;
      const targetScale = inspection ? 2.1 : 1;
      pan = pan.map((value, i) => value + (target[i] - value) * ease);
      magnification += (targetScale - magnification) * ease;
      gl.uniform3f(uniforms.assemblyCenter, pan[0], pan[1], 0);
      scale *= magnification;
      for (const marker of markers) {
        const [x, y] = project(marker.point);
        const u = .5 + (x - pan[0]) * scale * zoom / Math.max(1, aspect) / 2;
        const v = .5 - (y - pan[1]) * scale * zoom * Math.min(1, aspect) / 2;
        marker.button.hidden = opening < .78 || sy * cp < .35 || u < .045 || u > .955 || v < .06 || v > .94;
        marker.button.style.left = (canvas.offsetLeft + u * bounds.width) + "px";
        marker.button.style.top = (canvas.offsetTop + v * bounds.height) + "px";
      }
      if (Math.abs(magnification - targetScale) > .001 || Math.hypot(target[0] - pan[0], target[1] - pan[1]) > .15) refresh();
    }
    scale *= zoom;
    const focus = resetPose.focus;
    if (focus) {
      const [x, y, z] = focus.point.map((coordinate, axis) => coordinate - model.center[axis]);
      const [left, top] = focus.anchor;
      scale = focus.scale * zoom;
      gl.uniform3f(uniforms.assemblyCenter,
        -sy*x + cy*y - (2*left - 1) * Math.max(1, aspect) / scale,
        -cy*sp*x - sy*sp*y + cp*z - (1 - 2*top) / (Math.min(1, aspect) * scale),
        0);
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.camera, false, [-sy, -cy*sp, cy*cp, cy, -sy*sp, sy*cp, 0, cp, sp]);
    gl.uniform2f(uniforms.scale, scale / Math.max(1, aspect), scale * Math.min(1, aspect));
    gl.uniform1f(uniforms.depth, 1 / (1.3 * Math.hypot(...extent)));
    gl.uniform1f(uniforms.edges, 0);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 1);
    draw(solid, gl.TRIANGLES);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (showEdges) {
      gl.uniform1f(uniforms.edges, 1);
      draw(outlines, gl.LINES);
    }
  }

  function refresh() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  }

  function move(dx, dy) {
    yaw += dx;
    pitch = Math.max(-1.36, Math.min(1.36, pitch + dy));
    refresh();
  }

  function changeZoom(factor) {
    zoom = Math.min(3, Math.max(.6, zoom * factor));
    refresh();
  }

  function stopIntro() {
    if (intro) cancelAnimationFrame(intro);
    intro = 0;
  }

  function stopDoor() {
    if (doorAnimation) cancelAnimationFrame(doorAnimation);
    doorAnimation = 0;
  }

  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    stopIntro();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    move((event.clientX - drag.x) * .009, (event.clientY - drag.y) * .009);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(event, () => { drag = null; });
  }
  const directions = { ArrowLeft: [-.18, 0], ArrowRight: [.18, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] };
  canvas.addEventListener("keydown", event => {
    if (!directions[event.key] && !["+", "=", "-"].includes(event.key)) return;
    event.preventDefault();
    stopIntro();
    if (directions[event.key]) move(...directions[event.key]);
    else changeZoom(event.key === "-" ? 1/1.25 : 1.25);
  });
  meshButton.addEventListener("click", () => {
    showEdges = !showEdges;
    meshButton.setAttribute("aria-pressed", String(showEdges));
    refresh();
  });
  resetButton.addEventListener("click", () => {
    stopIntro();
    ({ yaw, pitch } = resetPose);
    zoom = 1;
    refresh();
  });
  zoomIn?.addEventListener("click", () => changeZoom(1.25));
  zoomOut?.addEventListener("click", () => changeZoom(1/1.25));
  const observer = new ResizeObserver(refresh);
  observer.observe(canvas);
  canvas.addEventListener("webglcontextlost", () => {
    stopIntro();
    stopDoor();
    observer.disconnect();
    canvas.hidden = tools.hidden = hint.hidden = true;
    poster.hidden = false;
    markers.forEach(marker => { marker.button.hidden = true; });
  });
  canvas.hidden = tools.hidden = hint.hidden = false;
  render();
  poster.hidden = true;

  if (animate && !reduceMotion.matches) {
    const start = performance.now();
    const easeIn = time => {
      const completed = Math.min(1, (time - start) / 850);
      yaw = pose.yaw - .28 * (1 - completed) ** 3;
      render();
      intro = completed < 1 ? requestAnimationFrame(easeIn) : 0;
    };
    intro = requestAnimationFrame(easeIn);
  }

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopIntro();
      stopDoor();
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      gl.deleteBuffer(solid.buffer);
      gl.deleteBuffer(outlines.buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    async select(path, nextPose, motions) {
      if (destroyed) return;
      if (path !== modelSource) {
        const next = cached.get(path) ?? await load(path, motions);
        if (destroyed) return;
        cached.set(path, next);
        gl.deleteBuffer(solid.buffer);
        gl.deleteBuffer(outlines.buffer);
        solid = upload(gl, next.faces, next.stride);
        outlines = upload(gl, next.outlines, next.stride);
        model = next;
        modelSource = path;
      }
      stopIntro();
      zoom = 1;
      if (nextPose) {
        resetPose = nextPose;
        ({ yaw, pitch } = resetPose);
      }
      refresh();
    },
    inspect(marker) {
      if (destroyed || !model.door) return;
      inspection = marker;
      refresh();
    },
    setSeparation(amount) {
      if (destroyed || separation === amount) return;
      separation = amount;
      refresh();
    },
    setDoor(amount, animateDoor = false) {
      if (destroyed || !model.door || (amount === opening && !doorAnimation)) return;
      stopDoor();
      if (!animateDoor || reduceMotion.matches) {
        opening = amount;
        refresh();
        return;
      }
      const from = opening;
      const start = performance.now();
      const moveDoor = time => {
        const elapsed = Math.min(1, (time - start) / 420);
        opening = from + (amount - from) * (1 - (1 - elapsed) ** 3);
        render();
        doorAnimation = elapsed < 1 ? requestAnimationFrame(moveDoor) : 0;
      };
      doorAnimation = requestAnimationFrame(moveDoor);
    }
  };
}

