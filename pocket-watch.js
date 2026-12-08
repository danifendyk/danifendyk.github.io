const fullTurn = 2 * Math.PI;
const crownUp = Math.PI / 2 - Math.atan2(3.74106325812199, 23);
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const range = (value, start, end) => clamp((value - start) / (end - start));
const mix = (from, to, amount) => from + (to - from) * amount;
const pulse = (value, center, width) => Math.exp(-(((value - center) / width) ** 2));
const inspectMovement = progress => ease(range(progress, .14, .34)) * (1 - ease(range(progress, .49, .71)));
const gearStop = .49;
const bridgeStop = .72;
const assemblyTimeline = [
  [0, 0], [360, 0],
  [4200, gearStop], [4880, gearStop],
  [7640, bridgeStop], [8290, bridgeStop],
  [12050, 1]
];
const peelStart = room => room * .9;
const peelEnd = (room, height) => room + height * .12;
const flightStart = (room, height) => room - height * .025;
const dialId = 44;
const turningGears = new Set([5, 7, 8, 10, 11, 13, 14, 16, 17, 23, 24, 26, 30, 32, 37, 39, 40, 41, 65, 74, 77, 79, 81, 82, 99]);
const bridges = new Set([1, 27, 28, 34, 42, 43]);
const fasteners = new Set([85, 86, 87, 88, 100, 101, 102, 103, 104, 109, 113, 114]);
// Each wheel and pinion in a stack shares the pivot taken from its CAD shaft.
const axleStacks = [
  { shaft: 4, pieces: [2, 3, 4, 5, 29, 30, 74, 75, 76, 99], start: .075, seat: .36, direction: 1 },
  { shaft: 6, pieces: [6, 7, 8, 36, 37, 41, 45, 46], start: .12, seat: .40, direction: -1 },
  { shaft: 9, pieces: [9, 10, 11], start: .16, seat: .43, direction: 1 },
  { shaft: 12, pieces: [12, 13, 14, 47], start: .20, seat: .46, direction: -1 },
  { shaft: 15, pieces: [15, 16, 17], start: .24, seat: .49, direction: 1 },
  { shaft: 22, pieces: [22, 23, 24, 25, 26, 69, 70, 71, 72, 73], start: .19, seat: .48, direction: -1 }
];
const stackByPart = new Map(axleStacks.flatMap(stack => stack.pieces.map(id => [id, stack])));
// The envelope and the dial sit on the main axis, in rear-to-front order.
const caseLayers = new Map([
  [56, [-45, .68, .94]], [55, [-37, .66, .92]], [52, [-28, .68, .93]], [51, [-20, .63, .84]],
  [44, [19, .72, .89]], [48, [26, .77, .925]], [49, [29.5, .785, .94]], [50, [32, .80, .945]],
  [53, [38, .835, .97]], [54, [47, .88, 1]]
]);
const crownAssembly = new Set([57, 58, 59, 60, 64]);

function timelinePosition(timeline, time) {
  const next = timeline.findIndex(([end], index) => index > 0 && time <= end);
  if (next < 0) return timeline.at(-1)[1];
  const [fromTime, fromPosition] = timeline[next - 1];
  const [toTime, toPosition] = timeline[next];
  return mix(fromPosition, toPosition, ease(range(time, fromTime, toTime)));
}

function timelineTime(timeline, position) {
  const next = timeline.findIndex(([, end], index) => index > 0 && position <= end);
  if (next < 0) return timeline.at(-1)[0];
  const [fromTime, fromPosition] = timeline[next - 1];
  const [toTime, toPosition] = timeline[next];
  if (fromPosition === toPosition || position <= fromPosition) return fromTime;
  if (position >= toPosition) return toTime;
  const fraction = range(position, fromPosition, toPosition);
  // Invert smoothstep so resuming a paused chapter preserves its designed speed.
  const time = .5 - Math.sin(Math.asin(1 - 2 * fraction) / 3);
  return mix(fromTime, toTime, time);
}

const vertexShader = `
attribute vec3 position, normal, metal;
uniform mat3 camera, partRotation;
uniform vec3 translation, center, partPivot;
uniform vec2 scale, spindle, hand, handAcross;
uniform vec2 inkOffset;
uniform float depth, perspective;
varying vec3 lightingNormal, surfaceColor;
varying vec3 viewToEye;
varying vec2 dialPoint, machiningPoint;
varying float faceAlignment;
void main() {
  vec3 point = position / 128.0;
  machiningPoint = point.xy - partPivot.xy;
  faceAlignment = abs(normal.z);
  vec3 direction = normal;
  mat2 rotation = mat2(hand.x, hand.y, -hand.y, hand.x);
  vec2 fromSpindle = point.xy - spindle;
  fromSpindle += handAcross * dot(fromSpindle, handAcross);
  point.xy = spindle + rotation * fromSpindle;
  direction.xy = rotation * direction.xy;
  vec3 rotated = partPivot + partRotation * (point - partPivot);
  vec3 view = camera * (rotated + translation) - center;
  lightingNormal = camera * partRotation * direction;
  surfaceColor = metal;
  dialPoint = point.xy;
  viewToEye = vec3(0.0, 0.0, 1.0) - view * perspective;
  gl_Position = vec4(view.xy * scale + inkOffset, -view.z * depth, max(.68, viewToEye.z));
}`;

const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 lightingNormal, surfaceColor;
varying vec3 viewToEye;
varying vec2 dialPoint, machiningPoint;
varying float faceAlignment;
uniform float opacity, finish, lightTravel, lightPulse, inspection, dialReadability, glassLift, miniature, inkPass;
float softbox(vec3 ray, vec3 direction, float width) {
  return smoothstep(width, min(1.0, width + .12), dot(ray, normalize(direction)));
}
vec3 movementMetal(vec3 ray, float key, float fill, float rim, float strip, float edge) {
  bool brass = surfaceColor.r > surfaceColor.g * 1.14 && surfaceColor.g > surfaceColor.b * 1.3;
  bool ruby = surfaceColor.r > surfaceColor.b * 1.5 && surfaceColor.g < surfaceColor.b;
  bool blueSteel = surfaceColor.r < surfaceColor.g * .79;
  bool plate = finish < -1.5;
  bool bridge = finish < -.5 && !plate;
  vec3 base = plate ? vec3(.26,.31,.39) : bridge ? vec3(.58,.65,.75) : surfaceColor;
  vec3 specular = vec3(.80,.91,1.0);
  if (brass) {
    base = mix(vec3(.82,.52,.135), vec3(1.0,.79,.27), smoothstep(.52,.66,surfaceColor.g));
    specular = vec3(1.0,.79,.40);
  } else if (ruby) {
    base = vec3(.70,.065,.20);
    specular = vec3(1.0,.38,.49);
  } else if (blueSteel) {
    base *= vec3(.60,.73,.98);
    specular = vec3(.46,.68,1.0);
  }

  float r = length(machiningPoint);
  float grain = 0.0;
  #ifdef FILTER_GROOVES
  float spacing = 32.0 * r;
  float frequency = fwidth(spacing);
  grain = cos(spacing + .32 * sin(2.7 * r)) * (1.0 - smoothstep(.45, 2.0, frequency));
  #endif
  vec2 tangent = vec2(-machiningPoint.y, machiningPoint.x) / max(r, .001);
  float brushed = smoothstep(.12, 1.5, r) * smoothstep(.78, .99, faceAlignment);
  float glint = pow(abs(dot(tangent, normalize(vec2(.7,.48)))), 7.0) * brushed;
  float studio = softbox(ray, vec3(-.28,.28,.92), .72);
  float light = .31 + .51 * key + .16 * fill;
  light += brushed * grain * (plate ? .008 : .014);
  light += glint * (brass ? .135 : .07);
  float polish = plate ? .30 : bridge ? .59 : 1.0;
  float gloss = .29 * strip + .34 * edge + .13 * studio + .18 * rim;
  vec3 bounce = brass ? vec3(.16,.105,.023) : vec3(.065,.08,.11);
  return base * light + specular * gloss * polish + bounce * inspection;
}
void main() {
  float dialRadius = length(dialPoint);
  bool gilt = surfaceColor.g - surfaceColor.b > .18;
  if (inkPass > .5 && (!gilt || dialRadius > 15.35)) discard;
  vec3 n = normalize(lightingNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 eye = normalize(viewToEye);
  vec3 ray = reflect(-eye, n);
  float key = max(dot(n, normalize(vec3(-.62,.68,.84))), 0.0);
  float rim = pow(1.0 - abs(dot(n, eye)), 1.8);
  float strip = softbox(ray, vec3(-.77,.47,.58), .82);
  float edge = softbox(ray, vec3(.75,-.28,.52), .86);
  float broad = softbox(ray, vec3(-.06,.82,-.28), .33);
  vec3 reflection = vec3(.41,.57,.76) * (.24 * broad + .20 * rim)
    + vec3(.92,.98,1.0) * (.77 * strip)
    + vec3(1.0,.88,.73) * (.53 * edge);
  float fill = max(dot(n, normalize(vec3(.54,-.42,.49))), 0.0);
  vec3 lit;
  float alpha = opacity;
  if (finish < .5) {
    lit = movementMetal(ray, key, fill, rim, strip, edge);
  } else if (finish > 3.5 && finish < 4.5) {
    float stripePosition = dot(dialPoint, normalize(vec2(.66, .75))) - mix(-13.0, 12.0, glassLift);
    float windowLight = exp(-stripePosition * stripePosition / 2.7)
      * (1.0 - smoothstep(14.8, 17.45, length(dialPoint)));
    float liftedEdge = smoothstep(16.45, 17.23, length(dialPoint)) * smoothstep(.02, .44, glassLift);
    float silver = max(max(strip, glassLift * windowLight), liftedEdge * .86);
    lit = mix(vec3(.16,.26,.38), vec3(.93,.97,1.0), min(1.0, .29 * rim + .87 * silver));
    alpha *= .24 + .57 * rim + .84 * silver;
  } else if (finish > 2.5) {
    lit = surfaceColor * (.73 + .24 * key) + reflection * .48;
    vec3 clockHand = finish > 4.5 ? vec3(1.0,.77,.40) : vec3(.90,.96,1.0);
    lit = mix(lit, clockHand * (.82 + .18 * key), dialReadability * .83);
  } else if (finish > 1.5) {
    float softBand = softbox(ray, vec3(.46,.35,.58), .45);
    lit = surfaceColor * (.10 + .20 * key) + reflection + vec3(.12,.17,.24) * softBand;
  } else if (surfaceColor.r < .18 && surfaceColor.b > .25) {
    float r = dialRadius;
    float angle = atan(dialPoint.y, dialPoint.x);
    float grooves = cos(206.0 * angle);
    #ifdef FILTER_GROOVES
    float angularPixel = length(vec2(dFdx(dialPoint.x), dFdy(dialPoint.y))) / max(r, .1);
    grooves *= 1.0 - smoothstep(.8, 2.6, 206.0 * angularPixel);
    #endif
    float brushed = smoothstep(1.5, 4.5, r) * (.033 * grooves * (1.0 - .78 * miniature) + .07 * cos(2.0 * angle - .5));
    lit = surfaceColor * (.82 + .45 * key + brushed)
      + vec3(.035,.105,.16) * (.36 + .36 * cos(angle + .7));
    float dialEdge = smoothstep(16.95, 17.55, r);
    lit = mix(lit, lit * .89 + dialEdge * vec3(.09,.17,.23), dialReadability) * (1.0 - .10 * miniature);
  } else if (gilt) {
    // Keep the gilt numerals and other gold printing distinct from the cream lettering.
    vec3 gold = mix(vec3(.99,.68,.26), vec3(1.0,.83,.48), .67 * key + .33 * strip);
    lit = mix(gold, vec3(1.0,.86,.54), .68 * dialReadability);
    lit = mix(lit, vec3(1.0,.90,.61), miniature * (1.0 - smoothstep(15.35, 15.85, dialRadius)) * .65);
  } else {
    lit = surfaceColor * (.58 + .33 * key) + reflection * .42;
    lit = mix(lit, mix(surfaceColor, vec3(1.0,.95,.72), .48), dialReadability);
  }
  vec3 sweep = vec3(lightTravel, .37, .83);
  lit += vec3(.31,.46,.76) * lightPulse * (.18 * max(dot(n, normalize(sweep)), 0.0)
    + .48 * softbox(ray, sweep, .68));
  gl_FragColor = vec4(clamp(lit, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}`;

function cameraAxes(progress, focus, peel) {
  const turn = ease(range(progress, .64, .97));
  const approach = Math.sin(Math.PI * ease(range(progress, .02, .61)));
  const closeTurn = Math.sin(Math.PI * ease(range(progress, .71, 1)));
  const front = 1 - ease(peel);
  const yaw = (-2.29 - .70 * focus + .05 * approach) * (1 - turn) + (.12 + .17 * closeTurn) * turn * front;
  const pitch = (.88 - .59 * focus + .10 * approach) * (1 - turn) + (.11 + .14 * closeTurn) * turn * front;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(crownUp), sr = Math.sin(crownUp);
  return [
    [cy * cr, -cy * sr, sy],
    [cp * sr + sp * sy * cr, cp * cr - sp * sy * sr, -sp * cy],
    [sp * sr - cp * sy * cr, sp * cr + cp * sy * sr, cp * cy]
  ];
}

function assemblyPose(piece, stack) {
  const { id, center } = piece;
  const z = center[2];
  if (id === 1) return [0, 0, 0, 0, 1];
  const layer = caseLayers.get(id);
  if (layer) return [0, 0, ...layer];
  if (crownAssembly.has(id)) {
    const angle = Math.PI / 2 - crownUp;
    return [11 * Math.cos(angle), 11 * Math.sin(angle), -28, .68, .93];
  }
  if (bridges.has(id)) return [0, 0, z < 0 ? -20 : 12, .40, .65];
  if (fasteners.has(id)) return [0, 0, z < 0 ? -25 : 15, .54, .72];
  // Internal parts retain their original X/Y. The depth spread follows the assembled CAD section.
  const separation = z < -.4 ? z * .96 - 2.2 : z * 1.2 + 3.4;
  return [0, 0, separation, stack?.start ?? .14, stack?.seat ?? .49];
}

function posePart(piece, progress, peel) {
  const local = range(progress, piece.enter, piece.seat);
  const remain = 1 - ease(local);
  const { offset, rotation, translation, turn, tilt, stays, frontGlass, trim } = piece;
  const release = stays ? 0 : ease(range(peel, frontGlass ? 0 : trim ? .20 : .38, frontGlass ? .79 : 1));
  const precession = tilt * Math.sin(Math.PI * local) ** 2 + release * (frontGlass ? -.72 : trim ? .39 : .17);
  const spin = turn * ease(fasteners.has(piece.id) ? range(local, .27, 1) : local);
  const rx = Math.cos(precession), sx = Math.sin(precession);
  const rz = Math.cos(spin), sz = Math.sin(spin);
  rotation.set([rz, sz * rx, sz * sx, -sz, rz * rx, rz * sx, 0, -sx, rx]);
  translation[0] = offset[0] * remain + release * (frontGlass ? 14 : trim ? -11 : -6);
  translation[1] = offset[1] * remain + release * (frontGlass ? -17 : 7);
  translation[2] = offset[2] * remain + release * (frontGlass ? 27 : trim ? -36 : -22);
  return remain;
}

function progressPath(header, dock, amount) {
  const y = header.height - .5;
  const start = `M0 ${y}`;
  const end = `H${header.width}`;
  if (!dock?.width || amount < .001) return start + end;

  const cx = dock.left - header.left + dock.width / 2;
  const cy = dock.top - header.top + dock.height / 2;
  const radius = dock.width / 2 + 3;
  const bend = 8;
  // The two shoulder arcs are tangent to both the straight line and the circle around the dial.
  const rise = y + bend - cy;
  const shoulder = Math.sqrt((radius + bend) ** 2 - rise ** 2);
  const ratio = radius / (radius + bend);
  const contactX = shoulder * ratio;
  const contactY = mix(y, cy + rise * ratio, amount);
  return start + `H${cx - shoulder}A${bend} ${bend * amount} 0 0 1 ${cx - contactX} ${contactY}` +
    `A${radius} ${radius * amount} 0 ${Number(rise < 0)} 0 ${cx + contactX} ${contactY}` +
    `A${bend} ${bend * amount} 0 0 1 ${cx + shoulder} ${y}` + end;
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
  return shader;
}

export function unpackWatchGeometry(compressed, vertexBytes) {
  const stride = 12;
  if (vertexBytes <= 0 || vertexBytes > compressed.byteLength || vertexBytes % stride ||
      (compressed.byteLength - vertexBytes) % 2) throw new Error("Geometría del reloj incompleta");
  const packed = new Uint8Array(compressed);
  const bytes = new Uint8Array(compressed.byteLength);
  const vertexCount = vertexBytes / stride;
  for (let field = 0; field < stride; field++) {
    for (let vertex = 0; vertex < vertexCount; vertex++) {
      bytes[vertex * stride + field] = packed[field * vertexCount + vertex];
    }
  }
  const indexCount = (bytes.length - vertexBytes) / 2;
  let index = 0;
  for (let i = 0; i < indexCount; i++) {
    index = (index + packed[vertexBytes + i] + 256 * packed[vertexBytes + indexCount + i]) & 0xffff;
    bytes[vertexBytes + 2 * i] = index & 255;
    bytes[vertexBytes + 2 * i + 1] = index >>> 8;
  }
  return bytes.buffer;
}

export function buildPocketRenderer(gl, data, { vertexBytes, pieces }) {
  const canvas = gl.canvas;
  const program = gl.createProgram();
  const derivatives = gl.getExtension("OES_standard_derivatives") ? "#extension GL_OES_standard_derivatives : enable\n#define FILTER_GROOVES\n" : "";
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, derivatives + fragmentShader);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const attrs = ["position", "normal", "metal"].map(name => gl.getAttribLocation(program, name));
  const u = Object.fromEntries(["camera", "translation", "center", "scale", "depth", "perspective",
    "spindle", "hand", "opacity", "finish", "partPivot", "partRotation", "lightTravel", "lightPulse",
    "inspection", "dialReadability", "handAcross", "glassLift", "miniature", "inkPass", "inkOffset"]
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data, 0, vertexBytes), gl.STATIC_DRAW);
  const indices = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data, vertexBytes), gl.STATIC_DRAW);
  attrs.forEach(attr => gl.enableVertexAttribArray(attr));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const centers = new Map(pieces.map(piece => [piece.id, piece.center]));
  const parts = pieces.map(piece => {
    const { id, center } = piece;
    const stays = id === dialId || Boolean(piece.hand);
    const stack = stackByPart.get(id);
    const shaft = stack && centers.get(stack.shaft);
    const spin = turningGears.has(id);
    const pivotXY = piece.hand?.slice(0, 2) ?? (spin && shaft ? shaft : center);
    const pivot = [pivotXY[0], pivotXY[1], center[2]];
    const turn = fasteners.has(id) ? 2 * fullTurn : spin ? (stack?.direction ?? 1) * fullTurn : 0;
    const tilt = id === 1 ? 0 : bridges.has(id) ? .15 : piece.shell && !stays ? .055 : 0;
    const [x, y, z, enter, seat] = assemblyPose(piece, stack);
    const frontGlass = piece.glass && center[2] > 0;
    const trim = piece.shell && !stays && !frontGlass;
    // The movement plate and bridges use satin finishes distinct from the polished wheels and pivots.
    const finish = id === 50 ? 5 : piece.glass ? 4 : piece.hand ? 3 : id === dialId ? 1 : piece.shell ? 2 :
      id === 1 ? -2 : bridges.has(id) ? -1 : 0;
    return { ...piece, offset: [x, y, z], stays, pivot, turn, tilt, enter, seat, frontGlass, trim, finish,
      rotation: new Float32Array(9), translation: [0, 0, 0] };
  });
  const face = parts.find(piece => piece.id === dialId);
  const dialParts = parts.filter(piece => piece.stays);
  const boundsLow = [0, 0, 0];
  const boundsHigh = [0, 0, 0];
  const movementLow = [0, 0];
  const movementHigh = [0, 0];
  const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);

  function drawPart(piece, seconds, readability) {
    const start = piece.vertex * 12;
    gl.vertexAttribPointer(attrs[0], 3, gl.SHORT, false, 12, start);
    gl.vertexAttribPointer(attrs[1], 3, gl.BYTE, true, 12, start + 6);
    gl.vertexAttribPointer(attrs[2], 3, gl.UNSIGNED_BYTE, true, 12, start + 9);
    gl.uniform3fv(u.translation, piece.translation);
    gl.uniform3fv(u.partPivot, piece.pivot);
    gl.uniformMatrix3fv(u.partRotation, false, piece.rotation);
    gl.uniform1f(u.finish, piece.finish);
    if (piece.hand) {
      const [x, y, origin] = piece.hand;
      const period = piece.id === 48 ? 43200 : piece.id === 49 ? 3600 : 60;
      const angle = Math.PI / 2 - crownUp - fullTurn * ((seconds % period) / period) - origin;
      const width = Math.sqrt(readability * (piece.id === 50 ? .54 : .48));
      gl.uniform2f(u.spindle, x, y);
      gl.uniform2f(u.hand, Math.cos(angle), Math.sin(angle));
      gl.uniform2f(u.handAcross, -Math.sin(origin) * width, Math.cos(origin) * width);
    } else {
      gl.uniform2f(u.spindle, 0, 0);
      gl.uniform2f(u.hand, 1, 0);
      gl.uniform2f(u.handAcross, 0, 0);
    }
    gl.drawElements(gl.TRIANGLES, piece.count, gl.UNSIGNED_SHORT, piece.index * 2);
  }

  function render(progress, date, { moving = false, peel = 0, travel = 0, light = 0, readability = 0,
    miniature = 0, docked = false, handheld = false } = {}) {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    const density = devicePixelRatio || 1;
    let sampling = moving ? Math.max(1.25, Math.min(density, handheld ? 1.5 : 1.75)) : Math.max(2.15, Math.min(density, 2.75));
    if (docked) sampling = Math.min(6, Math.max(4, density * 2));
    const ratio = Math.min(sampling, maxWidth / clientWidth, maxHeight / clientHeight,
      Math.sqrt(6500000 / (clientWidth * clientHeight)));
    const width = Math.round(clientWidth * ratio), height = Math.round(clientHeight * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const aspect = width / height;
    const focus = inspectMovement(progress);
    const axes = cameraAxes(progress, focus, peel);
    const dialOnly = peel === 1;
    const visibleParts = dialOnly ? dialParts : parts;
    boundsLow.fill(Infinity);
    boundsHigh.fill(-Infinity);
    movementLow.fill(Infinity);
    movementHigh.fill(-Infinity);
    for (const piece of visibleParts) {
      const remain = posePart(piece, progress, peel);
      if (dialOnly) continue;
      const [cx, cy, cz] = piece.center;
      // Keep the camera's framing stable while the case moves out of the shot.
      const [tx, ty, tz] = peel ? [0, 0, 0] : piece.translation;
      const [hx, hy, hz] = piece.half;
      axes.forEach(([x, y, z], axis) => {
        const position = x * (cx + tx) + y * (cy + ty) + z * (cz + tz);
        const extent = Math.abs(x) * hx + Math.abs(y) * hy + Math.abs(z) * hz + remain * Math.min(3, hz + .6);
        boundsLow[axis] = Math.min(boundsLow[axis], position - extent);
        boundsHigh[axis] = Math.max(boundsHigh[axis], position + extent);
        if (focus && !piece.shell && axis < 2) {
          movementLow[axis] = Math.min(movementLow[axis], position - extent);
          movementHigh[axis] = Math.max(movementHigh[axis], position + extent);
        }
      });
    }
    const projectRadius = (x, y, z) => Math.hypot(x, y) * face.half[0] + Math.abs(z) * face.half[2];
    const dialScale = mix(.91, .975, readability) *
      Math.min(aspect / projectRadius(...axes[0]), 1 / projectRadius(...axes[1]));
    const dialCenter = axes.map(axis => axis[0] * face.center[0] + axis[1] * face.center[1] + axis[2] * face.center[2]);
    let scale = dialScale;
    let center = dialCenter;
    let depthScale = .89 / 4;
    let perspective = 0;
    if (!dialOnly) {
      const [h, v, depth] = boundsHigh.map((high, i) => (high - boundsLow[i]) / 2);
      const toDial = ease(peel);
      const wideScale = .91 * Math.min(aspect / h, 1 / v);
      const [gearWidth, gearHeight] = movementHigh.map((high, i) => (high - movementLow[i]) / 2);
      const closeScale = focus ? Math.min(wideScale * 1.61, 1.05 * Math.min(aspect / gearWidth, 1 / gearHeight)) : wideScale;
      scale = mix(mix(wideScale, closeScale, focus), dialScale, toDial);
      center = boundsHigh.map((high, axis) => {
        const wide = (high + boundsLow[axis]) / 2;
        const close = focus && axis < 2 ? (movementHigh[axis] + movementLow[axis]) / 2 : wide;
        return mix(mix(wide, close, focus), dialCenter[axis], toDial);
      });
      const sceneDepth = depth + 45 * peel;
      depthScale = .63 / sceneDepth;
      perspective = (.13 + .09 * focus + .09 * pulse(peel, .32, .22)) * (1 - toDial) / Math.max(12, sceneDepth);
      scale *= 1 - perspective * sceneDepth * .34;
    }
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u.camera, false, axes[0].flatMap((_, i) => axes.map(axis => axis[i])));
    gl.uniform3fv(u.center, center);
    gl.uniform2f(u.scale, scale / aspect, scale);
    gl.uniform1f(u.depth, depthScale);
    gl.uniform1f(u.perspective, perspective);
    gl.uniform1f(u.lightTravel, -.95 + 1.9 * travel);
    gl.uniform1f(u.lightPulse, light);
    gl.uniform1f(u.inspection, focus);
    gl.uniform1f(u.dialReadability, readability);
    gl.uniform1f(u.miniature, miniature);
    gl.uniform1f(u.glassLift, ease(range(peel, .02, .75)));
    gl.uniform1f(u.opacity, 1);
    gl.uniform1f(u.inkPass, 0);
    gl.uniform2f(u.inkOffset, 0, 0);
    const seconds = date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
    const transparent = [];
    const [dx, dy, dz] = axes[2];
    for (const part of visibleParts) {
      const glass = .17 + (part.frontGlass ? .35 * pulse(peel, .30, .22) : 0);
      const enclosure = part.shell || part.id === 43 ? 1 - ease(range(focus, .08, .92)) : 1;
      const opacity = (part.glass ? glass : 1) * enclosure * (part.stays ? 1 :
        1 - ease(range(peel, part.frontGlass ? .23 : part.trim ? .35 : .42, part.frontGlass ? .77 : .96)));
      if (opacity >= 1) {
        drawPart(part, seconds, readability);
        if (part === face && dialOnly && miniature > 0) {
          // Keep the original gilt lettering legible at a fraction of its full size.
          const stroke = .48 * miniature;
          gl.uniform1f(u.inkPass, 1);
          for (const [x, y] of [[stroke, 0], [-stroke, 0], [0, stroke], [0, -stroke]]) {
            gl.uniform2f(u.inkOffset, x / clientWidth, y / clientHeight);
            drawPart(part, seconds, readability);
          }
          gl.uniform1f(u.inkPass, 0);
          gl.uniform2f(u.inkOffset, 0, 0);
        }
      } else if (opacity > .005) {
        const [x, y, z] = part.center.map((value, axis) => value + part.translation[axis]);
        transparent.push({ part, opacity, z: x * dx + y * dy + z * dz });
      }
    }
    if (!transparent.length) return;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const { part, opacity } of transparent.sort((a, b) => a.z - b.z)) {
      if (part.glass) gl.enable(gl.CULL_FACE);
      else gl.disable(gl.CULL_FACE);
      gl.uniform1f(u.opacity, opacity);
      drawPart(part, seconds, readability);
    }
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  render.dispose = () => {
    gl.deleteBuffer(vertices);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  };
  return render;
}

export function mountPocketWatch() {
  const scene = document.querySelector(".pocket-story");
  const stage = scene.querySelector(".pocket-stage");
  const frame = scene.querySelector(".pocket-frame");
  const visual = scene.querySelector(".pocket-visual");
  const canvas = scene.querySelector("canvas");
  const poster = scene.querySelector(".pocket-poster");
  const sideTime = scene.querySelector(".pocket-time");
  const flight = document.querySelector(".pocket-flight");
  const dock = document.querySelector(".pocket-nav-frame");
  const navTime = document.querySelector(".pocket-nav-time");
  const coverTime = sideTime.querySelector("time");
  const home = document.querySelector("#home-view");
  const header = document.querySelector(".masthead");
  const track = header.querySelector("#read-progress-track");
  const phase = scene.querySelector(".pocket-phase");
  const toggle = scene.querySelector(".pocket-toggle");
  const advance = scene.querySelector(".pocket-forward");
  const play = scene.querySelector(".pocket-play");
  const playLabel = play.lastElementChild;
  const invitation = scene.querySelector(".pocket-invitation");
  const motion = matchMedia("(prefers-reduced-motion: reduce), (max-height: 480px)");
  const narrow = matchMedia("(max-width: 760px)");
  const compact = matchMedia("(max-width: 359px)");
  const formatter = new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });
  const states = ["Despiece del reloj", "Tren de engranajes", "Cierre de la caja", ""];
  const assemblyEnd = .83;
  let queued = 0, moving = false, settledTimer, compactPose = 1;
  let gl, fullDraw, dialDraw, lastFrame = "", lastScene = "", headerHeight = 0, lastTrack;
  const requested = new Set();
  let displayDistance, lastUpdate = 0, playbackFrame = 0;
  let viewportWidth = innerWidth, assemblyRoom = 0, clockSecond, local;
  const openingHash = ["", "#inicio", "#reloj-de-bolsillo"].includes(location.hash);
  let autoplayPending = openingHash && !motion.matches && !new URLSearchParams(location.search).has("proyecto");
  let autoplayTimer = 0, visualReady = false;

  scene.dataset.interactive = "";

  function placeModel(pastCover, travel, stageTop, peel) {
    const destination = compact.matches ? navTime : dock;
    const flying = !pastCover && travel > 0;
    const host = flying ? flight : pastCover && !compact.matches ? destination : frame;
    flight.hidden = !flying;
    if (visual.parentElement !== host) {
      visual.style.cssText = "";
      host.append(visual);
    }
    if (!flying) return;
    const source = frame.getBoundingClientRect();
    const target = destination.getBoundingClientRect();
    const x = source.left + source.width / 2;
    const y = source.top + source.height / 2 + Math.max(0, headerHeight - stageTop);
    const endX = target.left + target.width / 2;
    const endY = target.top + target.height / 2;
    const height = Math.min(source.width, source.height);
    // A square canvas fits the detached circular dial and keeps its diameter during docking.
    const widthInFlight = peel === 1 ? height : source.width;
    const heightInFlight = peel === 1 ? height : source.height;
    const targetSize = destination === navTime ? target.width : target.height;
    const scale = mix(1, targetSize / height, ease(range(travel, 0, .96)));
    const nextX = mix(x, endX, travel * (2 - travel));
    const nextY = mix(y, endY, travel ** 1.38);
    visual.style.width = widthInFlight + "px";
    visual.style.height = heightInFlight + "px";
    visual.style.transform = `translate3d(${nextX - widthInFlight / 2}px, ${nextY - heightInFlight / 2}px, 0) scale(${scale})`;
    visual.style.setProperty("--flight-shadow", ease(range(travel, .66, 1)));
    visual.style.opacity = destination === navTime ? 1 - ease(range(travel, .64, .96)) : 1;
  }

  function updateBackdrop(progress, travel, light) {
    const key = [progress, travel, light].join("/");
    if (lastScene === key) return;
    lastScene = key;
    const lightX = (narrow.matches ? 47 : 57) + 12 * progress + 20 * travel;
    const lightY = 51 - 10 * Math.sin(progress * Math.PI) - 30 * travel;
    const properties = {
      "--grid-x": (34 * progress - 12) + "px",
      "--grid-y": (-23 * progress) + "px",
      "--grid-tilt": (-4 + 7 * progress) + "deg",
      "--light-angle": (-46 + 132 * progress) + "deg",
      "--ring-scale": .89 + .12 * progress + .036 * light,
      "--ring-opacity": .26 + .42 * light,
      "--highlight": .15 + .45 * light,
      "--viewport-edge": 1 - inspectMovement(progress),
      "--scene-alpha": 1 - ease(travel),
      "--copy-alpha": 1 - ease(range(travel, .02, .58))
    };
    if (narrow.matches) {
      // Move a composited glow instead of repainting two full-screen gradients on each frame.
      properties["--glow-x"] = (lightX - 50) + "%";
      properties["--glow-y"] = (lightY - 49) + "%";
    } else {
      properties["--light-x"] = lightX + "%";
      properties["--light-y"] = lightY + "%";
    }
    for (const [property, value] of Object.entries(properties)) stage.style.setProperty(property, value);
  }

  function update(timestamp) {
    queued = 0;
    if (document.hidden) return;
    const headerBottom = header.offsetHeight;
    if (headerHeight !== headerBottom) {
      headerHeight = headerBottom;
      document.documentElement.style.setProperty("--pocket-header", headerHeight + "px");
    }
    const bounds = scene.getBoundingClientRect();
    const stageBounds = stage.getBoundingClientRect();
    const room = scene.offsetHeight - stage.offsetHeight;
    assemblyRoom = room;
    const actualDistance = Math.max(0, headerBottom - bounds.top);
    const delta = actualDistance - displayDistance;
    const elapsed = Math.min(timestamp - lastUpdate, 42);
    lastUpdate = timestamp;
    // Smooth wheel increments, while jumps to anchored sections still land immediately.
    if (motion.matches || home.hidden || !Number.isFinite(delta) || Math.abs(delta) > 150 || Math.abs(delta) < .45) {
      displayDistance = actualDistance;
    } else {
      displayDistance = mix(displayDistance, actualDistance, 1 - Math.exp(-elapsed / 36));
      refresh();
    }
    const distance = displayDistance;
    const flightEnd = room + stageBounds.height * .93;
    const progress = motion.matches || room <= 0 ? compactPose : clamp(distance / (room * assemblyEnd));
    const state = progress < .18 ? 0 : progress < bridgeStop ? 1 : progress < .999 ? 2 : 3;
    const pastCover = home.hidden || (motion.matches
      ? bounds.bottom <= headerBottom + Math.min(150, stageBounds.height * .22)
      : distance >= flightEnd);
    // The stage releases as Projects enters the viewport, while the dial keeps flying to the header.
    const peel = pastCover ? 1 : motion.matches ? 0 : ease(range(distance, peelStart(room), peelEnd(room, stageBounds.height)));
    const travel = motion.matches ? 0 : ease(range(distance, flightStart(room, stageBounds.height), flightEnd));
    const light = motion.matches ? 0 : .64 * pulse(progress, .37, .07) + .48 * pulse(progress, .67, .054) +
      .91 * pulse(progress, .958, .037) + .36 * pulse(peel, .35, .20) * ease(peel * 5);
    const digital = compact.matches;
    const showDigital = digital && (pastCover || travel > 0);
    navTime.hidden = !pastCover && !showDigital;
    navTime.classList.toggle("sr-only", !digital);
    navTime.style.opacity = showDigital && !pastCover ? ease(range(travel, .63, .95)) : 1;
    const now = new Date();
    const second = Math.floor(now.getTime() / 1000);
    if (second !== clockSecond) {
      clockSecond = second;
      local = formatter.format(now);
      coverTime.textContent = local;
      coverTime.dateTime = local;
      navTime.dateTime = local;
    }
    const headerTime = digital ? local.slice(0, 5) : local;
    if (navTime.textContent !== headerTime) navTime.textContent = headerTime;
    placeModel(pastCover, travel, stageBounds.top, peel);
    const contour = digital ? 0 : pastCover ? 1 : ease(range(travel, .76, .99));
    const path = progressPath(header.getBoundingClientRect(), contour ? dock.getBoundingClientRect() : null, contour);
    if (path !== lastTrack) {
      track.setAttribute("d", path);
      lastTrack = path;
    }
    sideTime.hidden = pastCover || peel > 0 || state !== 3;
    updateBackdrop(progress, travel, light);
    if (scene.dataset.state !== String(state)) {
      scene.dataset.state = String(state);
      if (state === 3 && (document.activeElement === advance || document.activeElement === play)) {
        invitation.focus({ preventScroll: true });
      }
    }
    const phaseName = state === 1 && progress > gearStop + .003 ? "Puentes y tornillos" : states[state];
    if (phase.textContent !== phaseName) phase.textContent = phaseName;
    const cue = state === 0 ? "Bajá para armarlo" : "Seguí bajando";
    if (advance.firstElementChild.textContent !== cue) advance.firstElementChild.textContent = cue;
    if (pastCover && digital) return;
    if (!fullDraw) load(pastCover);
    const draw = fullDraw ?? (pastCover ? dialDraw : undefined);
    if (canvas.hidden === Boolean(draw)) canvas.hidden = !draw;
    const pose = pastCover ? 1 : progress;
    const readability = pastCover ? 1 : ease(range(travel, .52, 1));
    const miniature = pastCover ? 1 : ease(range(travel, .78, 1));
    const sweeping = (moving || playbackFrame !== 0) && !pastCover;
    if (draw) {
      const nextFrame = [pose, peel, readability, miniature, pastCover, local, canvas.clientWidth, canvas.clientHeight, sweeping, narrow.matches, devicePixelRatio].join("/");
      if (nextFrame !== lastFrame) {
        lastFrame = nextFrame;
        draw(pose, now, { moving: sweeping, peel, travel: progress, light: pastCover ? 0 : light, readability,
          miniature, docked: pastCover, handheld: narrow.matches });
      }
    } else {
      poster.dataset.view = peel === 1 ? "dial" : peel > 0 ? "peel" : state === 3 ? "face" : state === 0 ? "parts" : "movement";
      poster.style.setProperty("--peel", peel);
      poster.style.setProperty("--dial-size", mix(.934, 1, readability));
      const seconds = now.getSeconds();
      const minutes = now.getMinutes() + seconds / 60;
      poster.style.setProperty("--seconds", seconds * 6 + "deg");
      poster.style.setProperty("--minutes", minutes * 6 + "deg");
      poster.style.setProperty("--hours", ((now.getHours() % 12) + minutes / 60) * 30 + "deg");
    }
    scheduleAutoplay();
  }

  function refresh() {
    if (!queued) queued = requestAnimationFrame(update);
  }

  async function load(dialOnly) {
    const purpose = dialOnly ? "dial" : "assembly";
    if (requested.has(purpose)) return;
    requested.add(purpose);
    try {
      gl ??= canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
      if (!gl || !("DecompressionStream" in window)) return;
      const request = asset => Promise.all([
        fetch("./media/" + asset + ".json"), fetch("./media/" + asset + "-geometria.bin.gz")
      ]);
      const mobileAssembly = !dialOnly && narrow.matches;
      let [json, mesh] = await request(dialOnly ? "bolsillo-esfera" : mobileAssembly ? "bolsillo-movil" : "bolsillo");
      if (mobileAssembly && (!json.ok || !mesh.ok)) [json, mesh] = await request("bolsillo");
      if (!json.ok || !mesh.ok) return;
      const [description, packed] = await Promise.all([
        json.json(), new Response(mesh.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()
      ]);
      if (gl.isContextLost() || (dialOnly && fullDraw)) return;
      const render = buildPocketRenderer(gl, unpackWatchGeometry(packed, description.vertexBytes), description);
      if (dialOnly) dialDraw = render;
      else {
        fullDraw = render;
        dialDraw?.dispose();
        dialDraw = undefined;
      }
      lastFrame = "";
    } catch (error) {
      console.warn("Se usa la imagen del reloj de bolsillo.", error);
    } finally {
      if (!dialOnly) visualReady = true;
      refresh();
    }
  }

  canvas.addEventListener("webglcontextlost", () => {
    fullDraw = dialDraw = undefined;
    canvas.hidden = true;
    refresh();
  });

  function cancelAutoplay() {
    autoplayPending = false;
    clearTimeout(autoplayTimer);
    autoplayTimer = 0;
  }

  function scheduleAutoplay() {
    if (!autoplayPending || !visualReady || autoplayTimer || document.hidden) return;
    autoplayTimer = window.setTimeout(() => {
      autoplayTimer = 0;
      if (document.hidden) return;
      cancelAutoplay();
      if (scrollY <= 16 && !home.hidden && !motion.matches) playAssembly(1);
    }, 550);
  }

  const resize = new ResizeObserver(() => {
    lastScene = "";
    refresh();
  });
  resize.observe(stage);
  resize.observe(header);
  new MutationObserver(refresh).observe(home, { attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("scroll", () => {
    if (autoplayPending && scrollY > 16) cancelAutoplay();
    moving = !motion.matches;
    clearTimeout(settledTimer);
    settledTimer = window.setTimeout(() => { moving = false; refresh(); }, 140);
    refresh();
  }, { passive: true });
  window.addEventListener("resize", () => {
    // The browser toolbar can change viewport height as the assembly scrolls in iOS.
    if (!narrow.matches || innerWidth !== viewportWidth) stopPlayback();
    viewportWidth = innerWidth;
    refresh();
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopPlayback();
    refresh();
  });
  motion.addEventListener("change", () => {
    interruptPlayback();
    refresh();
  });
  narrow.addEventListener("change", refresh);
  compact.addEventListener("change", refresh);
  toggle.addEventListener("click", () => {
    compactPose = compactPose === 1 ? .36 : 1;
    toggle.textContent = compactPose === 1 ? "Ver el mecanismo" : "Ver el reloj armado";
    refresh();
  });
  function stopPlayback() {
    if (!playbackFrame) return;
    cancelAnimationFrame(playbackFrame);
    playbackFrame = 0;
    delete play.dataset.playing;
    playLabel.textContent = "Ver armado";
    refresh();
  }
  function interruptPlayback() {
    cancelAutoplay();
    stopPlayback();
  }
  function playScroll(duration, positionAt, onFinish) {
    interruptPlayback();
    const started = performance.now();
    function playFrame(now) {
      const elapsed = Math.max(0, Math.min(now - started, duration));
      window.scrollTo({ top: positionAt(elapsed), behavior: "instant" });
      if (elapsed < duration) playbackFrame = requestAnimationFrame(playFrame);
      else {
        stopPlayback();
        onFinish?.();
      }
    }
    playbackFrame = requestAnimationFrame(playFrame);
  }
  function playAssembly(target) {
    if (motion.matches || home.hidden) return;
    const start = scene.getBoundingClientRect().top + scrollY - header.offsetHeight;
    assemblyRoom = scene.offsetHeight - stage.offsetHeight;
    const distance = assemblyRoom * assemblyEnd;
    const from = clamp((scrollY - start) / distance);
    if (target <= from) return;
    const fromTime = timelineTime(assemblyTimeline, from);
    const duration = timelineTime(assemblyTimeline, target) - fromTime;
    playScroll(duration, elapsed => start + assemblyRoom * assemblyEnd * timelinePosition(assemblyTimeline, fromTime + elapsed));
    play.dataset.playing = "";
    playLabel.textContent = "Pausar";
  }
  advance.addEventListener("click", () => {
    const from = clamp((header.offsetHeight - scene.getBoundingClientRect().top) /
      ((scene.offsetHeight - stage.offsetHeight) * assemblyEnd));
    playAssembly(from < gearStop - .004 ? gearStop : from < bridgeStop - .004 ? bridgeStop : 1);
  });
  play.addEventListener("click", () => {
    if (playbackFrame) stopPlayback();
    else playAssembly(1);
  });
  invitation.addEventListener("click", event => {
    if (motion.matches || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const projects = document.querySelector("#proyectos");
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || header.offsetHeight;
    const from = scrollY;
    const to = projects.getBoundingClientRect().top + from - padding;
    if (to <= from) return;
    event.preventDefault();
    const stageHeight = stage.offsetHeight;
    const room = scene.offsetHeight - stageHeight;
    const start = scene.getBoundingClientRect().top + from - header.offsetHeight;
    const assembled = Math.min(from, start + room * assemblyEnd);
    const firstLift = Math.min(to, start + mix(peelStart(room), peelEnd(room, stageHeight), .48));
    const clearDial = Math.min(to, start + peelEnd(room, stageHeight));
    const handoff = [[0, assembled], [1550, firstLift], [2530, clearDial], [4290, to]];
    const fromTime = timelineTime(handoff, from);
    playScroll(handoff.at(-1)[0] - fromTime, elapsed => timelinePosition(handoff, fromTime + elapsed), () => {
      if (location.hash !== invitation.hash) history.pushState(null, "", invitation.href);
      projects.querySelector("h2").focus({ preventScroll: true });
    });
  });
  window.addEventListener("wheel", interruptPlayback, { passive: true });
  window.addEventListener("pointerdown", event => {
    cancelAutoplay();
    if (!play.contains(event.target)) stopPlayback();
  }, { passive: true });
  window.addEventListener("keydown", event => {
    if (event.key === "Escape" || event.key === "Tab" || (event.target !== play &&
      [" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key))) interruptPlayback();
  });
  window.addEventListener("hashchange", interruptPlayback);
  window.addEventListener("popstate", interruptPlayback);
  function tick() {
    refresh();
    window.setTimeout(tick, 1015 - Date.now() % 1000);
  }
  tick();
}

