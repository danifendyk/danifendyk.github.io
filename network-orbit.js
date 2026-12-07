const vertexSource = `
attribute vec3 point, normal, color;
attribute float cable, material;
uniform mat3 view;
uniform vec2 scale;
uniform float depth, haloSize;
varying vec3 surface;
varying vec3 position, facing;
varying float route, materialType;
void main() {
  position = point / 64.0;
  vec3 projected = view * position;
  float haloOffset = material > 19.5 ? .00035 : 0.0;
  gl_Position = vec4(projected.xy * scale, -projected.z * depth - haloOffset, 1.0);
  gl_PointSize = haloSize;
  surface = color;
  facing = normal;
  route = cable;
  materialType = material;
}
`;
const fragmentSource = `
precision mediump float;
varying vec3 surface;
varying vec3 position, facing;
varying float route, materialType;
uniform sampler2D lightField;
uniform vec2 fieldSpan;
uniform vec3 fieldSpec;

vec4 sampleLights(vec2 uv, float slice) {
  vec2 tile = vec2(mod(slice, 2.0), floor(slice * .5)) * .5;
  vec2 texel = (.5 + uv * (fieldSpec.x - 1.0)) / (fieldSpec.x * 2.0);
  vec4 field = texture2D(lightField, tile + texel);
  float strength = field.a * fieldSpec.z;
  return vec4((field.rgb * 2.0 - 1.0) * strength, strength);
}

void main() {
  if (materialType > 19.5) {
    float radius = length(gl_PointCoord - .5) * 2.0;
    float glow = .37 * pow(max(0.0, 1.0 - radius), 2.2);
    float core = .94 * (1.0 - smoothstep(.07, .25, radius));
    gl_FragColor = vec4(mix(vec3(1.0, .66, .31), vec3(1.0, .96, .81), core), min(1.0, glow + core));
    return;
  }
  if (route > .5) {
    float streetCircuit = step(.87, surface.g) * (1.0 - step(.78, surface.b));
    gl_FragColor = vec4(surface * mix(.82, .48, streetCircuit), 1.0);
    return;
  }
  vec2 uv = position.xz / fieldSpan + .5;
  float height = max(0.0, position.y + 2.5);
  float slice = clamp(height / fieldSpec.y, 0.0, 3.0);
  float lower = floor(slice);
  vec4 field = mix(sampleLights(uv, lower), sampleLights(uv, min(3.0, lower + 1.0)), fract(slice));
  float atEdge = step(0.0, uv.x) * step(0.0, uv.y) * step(uv.x, 1.0) * step(uv.y, 1.0);
  float light = max(field.a * .13, dot(facing, field.rgb)) * atEdge * (1.0 - smoothstep(11.0, 20.0, height));
  vec3 night = surface * vec3(.23, .27, .34);
  night += (surface * vec3(1.84, 1.48, .98) + vec3(.19, .10, .026)) * light;
  if (materialType > 3.5 && materialType < 4.5) night = mix(night, vec3(.74, .54, .27), .55);
  if (materialType > 10.5 && materialType < 11.5) night = vec3(1.0, .93, .72);
  gl_FragColor = vec4(night, 1.0);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw Error("No se pudo compilar la vista de redes");
  }
  return shader;
}

async function prepare(canvas, signal) {
  if (!window.DecompressionStream) return;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  if (!gl) return;
  const response = await fetch("./media/redes-noche.bin.gz", { signal });
  if (!response.ok || !response.body) throw Error("No se pudo cargar el modelo de redes");
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const headerSize = 44;
  const stride = 14;
  if (signal.aborted || data.byteLength < headerSize) return;
  const header = new DataView(data);
  const triangles = header.getUint32(4, true), lines = header.getUint32(8, true);
  const halfWidth = header.getFloat32(12, true), halfLength = header.getFloat32(16, true);
  const resolution = header.getUint32(20, true), lights = header.getUint32(40, true);
  const spanX = header.getFloat32(24, true), spanZ = header.getFloat32(28, true);
  const heightStep = header.getFloat32(32, true), intensity = header.getFloat32(36, true);
  const vertexBytes = (triangles + lines + lights) * stride;
  const textureSize = 2 * resolution;
  if (header.getUint32(0) !== 0x4e334432 || headerSize + vertexBytes + textureSize ** 2 * 4 !== data.byteLength ||
      triangles % 3 || lines % 2 || resolution < 2 || resolution > 512 ||
      ![halfWidth, halfLength, spanX, spanZ, heightStep, intensity].every(value => Number.isFinite(value) && value > 0)) {
    throw Error("La geometría del modelo de redes está incompleta");
  }
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw Error("No se pudo preparar la vista de redes");
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, headerSize, vertexBytes), gl.STATIC_DRAW);
  for (const [name, size, type, normalized, offset] of [
    ["point", 3, gl.SHORT, false, 0], ["normal", 3, gl.BYTE, true, 6],
    ["color", 3, gl.UNSIGNED_BYTE, true, 9], ["cable", 1, gl.UNSIGNED_BYTE, false, 12],
    ["material", 1, gl.UNSIGNED_BYTE, false, 13]
  ]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, type, normalized, stride, offset);
  }
  const view = gl.getUniformLocation(program, "view");
  const scale = gl.getUniformLocation(program, "scale");
  const depth = gl.getUniformLocation(program, "depth");
  const haloSize = gl.getUniformLocation(program, "haloSize");
  const radius = Math.hypot(halfWidth, halfLength);
  const lightField = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, lightField);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, textureSize, textureSize, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array(data, headerSize + vertexBytes));
  gl.uniform1i(gl.getUniformLocation(program, "lightField"), 0);
  gl.uniform2f(gl.getUniformLocation(program, "fieldSpan"), spanX, spanZ);
  gl.uniform3f(gl.getUniformLocation(program, "fieldSpec"), resolution, heightStep, intensity);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.uniform1f(depth, 1 / (radius + 24));

  return {
    draw(yaw, pitch) {
      const density = Math.min(devicePixelRatio || 1, 1.85);
      const width = Math.round(canvas.clientWidth * density), height = Math.round(canvas.clientHeight * density);
      if (!width || !height) return;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const c = Math.cos(yaw), s = Math.sin(yaw), up = Math.cos(pitch), down = Math.sin(pitch);
      const aspect = width / height;
      const horizontal = Math.max(radius * .88, Math.abs(c) * halfWidth + Math.abs(s) * halfLength);
      const vertical = Math.max(radius * .88, Math.abs(s) * halfWidth + Math.abs(c) * halfLength) * down + up * 16;
      const fit = .985 * Math.min(aspect / horizontal, 1 / vertical);
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(view, false, [c, -s * down, s * up, 0, up, down, -s, -c * down, c * up]);
      gl.uniform2f(scale, fit / aspect, fit);
      gl.uniform1f(haloSize, Math.min(11, 5 + canvas.clientWidth / 160) * density);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, triangles);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.drawArrays(gl.LINES, triangles, lines);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, triangles + lines, lights);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(lightField);
      gl.deleteProgram(program);
    }
  };
}

export function mountNetworkOrbit(figure) {
  const stage = figure.querySelector(".network-stage");
  const canvas = stage.querySelector("canvas");
  const poster = stage.querySelector("img");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let model, frame = 0, previous, drag;
  let yaw = -.64, pitch = .84, rotating = !reduce.matches, visible = false, loading = false;

  function setRotation(next) {
    rotating = next;
    previous = undefined;
    refresh();
  }

  function refresh() {
    if (signal.aborted || frame || !model || document.hidden) return;
    frame = requestAnimationFrame(time => {
      frame = 0;
      if (rotating && visible) {
        if (previous !== undefined) yaw += Math.min(54, time - previous) * .00024;
        previous = time;
      }
      model.draw(yaw, pitch);
      if (rotating && visible) refresh();
    });
  }
  async function load() {
    if (loading) return;
    loading = true;
    try {
      const ready = await prepare(canvas, signal);
      if (!ready) return;
      if (signal.aborted) {
        ready.destroy();
        return;
      }
      model = ready;
      canvas.hidden = false;
      poster.hidden = true;
      refresh();
    } catch (error) {
      if (!signal.aborted) console.warn(error.message);
    }
  }
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    previous = undefined;
    if (visible) {
      load();
      refresh();
    }
  }, { threshold: .02 });
  viewObserver.observe(stage);
  const resize = new ResizeObserver(refresh);
  resize.observe(stage);
  document.addEventListener("visibilitychange", () => {
    previous = undefined;
    refresh();
  }, { signal });
  reduce.addEventListener("change", event => {
    if (event.matches) setRotation(false);
  }, { signal });
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    setRotation(false);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    yaw += (event.clientX - drag.x) * .009;
    pitch = Math.max(.4, Math.min(1.33, pitch + (event.clientY - drag.y) * .007));
    drag.x = event.clientX;
    drag.y = event.clientY;
    refresh();
  }, { signal });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(name, () => { drag = null; }, { signal });
  }
  canvas.addEventListener("keydown", event => {
    if (event.key === " ") {
      event.preventDefault();
      if (!event.repeat) setRotation(!rotating);
      return;
    }
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    setRotation(false);
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") yaw += event.key === "ArrowLeft" ? -.15 : .15;
    else pitch = Math.max(.4, Math.min(1.33, pitch + (event.key === "ArrowUp" ? .1 : -.1)));
    refresh();
  }, { signal });
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    model = undefined;
    canvas.hidden = true;
    poster.hidden = false;
  }, { signal });
  return () => {
    lifetime.abort();
    viewObserver.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    model?.destroy();
  };
}
