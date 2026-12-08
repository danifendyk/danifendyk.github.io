const primaryPose = { yaw: .78, pitch: .48 };
const materials = [
  [.65, .73, .77], [.89, .51, .30], [.44, .65, .69],
  [.69, .72, .76], [.58, .67, .73], [.79, .84, .84]
];
const geometryModule = "./cad-geometry.js?v=20261208-50";
const geometryJobs = new Map();
let geometryWorker;
let geometryJobId = 0;

function stopGeometryWorker(error) {
  geometryWorker?.terminate();
  geometryWorker = null;
  for (const job of geometryJobs.values()) job.reject(error);
  geometryJobs.clear();
}

async function prepareModel(...args) {
  let result;
  if (geometryWorker !== null && typeof Worker === "function") {
    try {
      if (!geometryWorker) {
        geometryWorker = new Worker(new URL(geometryModule, import.meta.url), { type: "module" });
        geometryWorker.addEventListener("error", stopGeometryWorker);
        geometryWorker.addEventListener("messageerror", stopGeometryWorker);
        geometryWorker.addEventListener("message", ({ data }) => {
          const { id } = data;
          const job = geometryJobs.get(id);
          if (!job) return;
          geometryJobs.delete(id);
          job.resolve(data);
        });
      }
      const id = ++geometryJobId;
      result = await new Promise((resolve, reject) => {
        geometryJobs.set(id, { resolve, reject });
        geometryWorker.postMessage({ id, args });
      });
    } catch (error) {
      stopGeometryWorker(error);
    }
  }
  if (result?.error) throw new Error(result.error);
  if (result) return result.model;
  const { prepareGeometry } = await import(geometryModule);
  return prepareGeometry(...args);
}

const vertexShader = [
  "attribute vec3 position, normal, material;",
  "attribute float onDoor;",
  "attribute vec4 travel;",
  "uniform float separation;",
  "uniform vec3 assemblyCenter;",
  "uniform mat3 camera;",
  "uniform mat2 doorRotation;",
  "uniform vec4 shaftRotation;",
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
  "  if (shaftRotation.z != 1.0 || shaftRotation.w != 0.0) {",
  "    mat2 rotation = mat2(shaftRotation.z, shaftRotation.w, -shaftRotation.w, shaftRotation.z);",
  "    posed.xy = shaftRotation.xy + rotation * (posed.xy - shaftRotation.xy);",
  "    surfaceNormal.xy = rotation * surfaceNormal.xy;",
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
  source, motionSource, palette = materials, pose = primaryPose, animate = false, autoFrame = false, articulated = false,
  opening = 0, markers = [], drive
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
    return prepareModel(buffer, palette, articulated, parts, drive);
  }

  let model = await load(source, motionSource);
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexShader));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentShader));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

  gl.useProgram(program);
  const uniforms = Object.fromEntries(["camera", "scale", "depth", "edges", "doorRotation", "hinge", "framing", "separation", "assemblyCenter", "shaftRotation"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const attributes = ["position", "normal", "material", "onDoor"].map(name => gl.getAttribLocation(program, name));
  const travelAttribute = gl.getAttribLocation(program, "travel");
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);
  gl.uniform4f(uniforms.shaftRotation, 0, 0, 1, 0);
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
  let inView = false;
  let contextLost = false;
  let gearChoice;
  let gearButtonState;
  let gearFrame = 0;
  let driveAngle = 0;
  const gearButton = root.querySelector("[data-model-drive]");
  const gearsEnabled = () => gearChoice ?? !reduceMotion.matches;
  const running = () => Boolean(drive && inView && !document.hidden && !contextLost && gearsEnabled());

  function draw(part, mode, ranges) {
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
    if (!ranges) {
      gl.drawArrays(mode, 0, part.vertices);
      return;
    }
    for (const { first, count, pivot = [0, 0], ratio } of ranges) {
      const angle = ratio * driveAngle;
      gl.uniform4f(uniforms.shaftRotation, ...pivot, Math.cos(angle), Math.sin(angle));
      gl.drawArrays(mode, first, count);
    }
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
    draw(solid, gl.TRIANGLES, model.faceRanges);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (showEdges) {
      gl.uniform1f(uniforms.edges, 1);
      draw(outlines, gl.LINES, model.outlineRanges);
    }
  }

  function refresh() {
    if (frame || destroyed || contextLost) return;
    frame = requestAnimationFrame(now => {
      frame = 0;
      const spin = running();
      updateDriveButton();
      if (spin && gearFrame) {
        // Eight input rpm for the demonstrator, with the output driven by the CAD tooth counts.
        driveAngle = (driveAngle + Math.min(now - gearFrame, 50) * Math.PI / 3750) % (4 * Math.PI);
      }
      gearFrame = spin ? now : 0;
      render();
      if (spin) refresh();
    });
  }

  function updateDriveButton() {
    if (!gearButton) return;
    const enabled = gearsEnabled();
    if (enabled === gearButtonState) return;
    gearButtonState = enabled;
    gearButton.textContent = enabled ? "Pausar engranajes" : "Girar engranajes";
    gearButton.setAttribute("aria-pressed", String(enabled));
  }

  function syncDrive() {
    updateDriveButton();
    if (!running()) gearFrame = 0;
    refresh();
  }

  const driveObserver = drive && new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .12;
    syncDrive();
  }, { threshold: .12 });
  if (driveObserver) {
    driveObserver.observe(canvas);
    gearButton?.addEventListener("click", () => {
      gearChoice = !gearsEnabled();
      syncDrive();
    });
    document.addEventListener("visibilitychange", syncDrive);
    reduceMotion.addEventListener("change", syncDrive);
    syncDrive();
  }

  function stopDrive() {
    driveObserver?.disconnect();
    document.removeEventListener("visibilitychange", syncDrive);
    reduceMotion.removeEventListener("change", syncDrive);
    if (frame) cancelAnimationFrame(frame);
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
    contextLost = true;
    stopIntro();
    stopDoor();
    stopDrive();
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
      stopDrive();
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

