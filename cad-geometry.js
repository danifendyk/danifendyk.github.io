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

function geometry({ points, triangles, groups }, palette, articulated, parts, drive) {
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
  const fixed = { faces: [], outlines: [] };
  const rotors = drive?.gears.map(({ group, teeth }) => ({ group, teeth, pivot: [Infinity, Infinity], high: [-Infinity, -Infinity], faces: [], outlines: [] })) ?? [];
  const sections = [fixed, ...rotors];
  const gearGroups = new Map(rotors.map(rotor => [rotor.group, rotor]));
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

  if (drive) {
    // The exported reducer has two parallel Z axes. The gear rims locate their centers.
    groups.forEach((group, face) => {
      const rotor = gearGroups.get(group);
      if (!rotor) return;
      for (const index of triangles.subarray(face * 3, face * 3 + 3)) {
        for (let axis = 0; axis < 2; axis++) {
          const value = points[index * 3 + axis] - center[axis];
          rotor.pivot[axis] = Math.min(rotor.pivot[axis], value);
          rotor.high[axis] = Math.max(rotor.high[axis], value);
        }
      }
    });
    for (const rotor of rotors) {
      rotor.pivot = rotor.pivot.map((low, i) => (low + rotor.high[i]) / 2);
      if (!rotor.pivot.every(Number.isFinite)) throw new Error("Falta un engranaje en la reductora");
    }
  }

  groups.forEach((group, face) => {
    const corners = triangles.subarray(face * 3, face * 3 + 3);
    const vertices = Array.from(corners, point);
    const normal = normalTo(...vertices);
    const moving = articulated ? group >> 7 : 0;
    const part = parts?.[group];
    const material = part?.color ?? palette[(articulated ? group & 0x7f : group) % palette.length];
    let section = gearGroups.get(group) ?? fixed;
    if (drive && group === drive.shafts) {
      const x = vertices.reduce((total, vertex) => total + vertex[0], 0) / 3;
      section = rotors.reduce((closest, rotor) => Math.abs(x - rotor.pivot[0]) < Math.abs(x - closest.pivot[0]) ? rotor : closest);
    }
    for (const vertex of vertices) {
      section.faces.push(...vertex, ...normal, ...material, moving);
      if (part) section.faces.push(...part.travel);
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
      const key = Math.min(a, b) + "/" + Math.max(a, b) + (drive ? "/" + (section.group ?? "fixed") : "");
      const edge = uniqueEdges.get(key);
      if (!edge) {
        uniqueEdges.set(key, { a, b, normal, moving, part, section, boundary: true, sharp: false });
      } else {
        edge.boundary = false;
        edge.sharp ||= normal.reduce((dot, value, axis) => dot + value * edge.normal[axis], 0) < .88;
      }
    }
  });

  for (const edge of uniqueEdges.values()) {
    if (edge.boundary || edge.sharp) {
      for (const vertex of [point(edge.a), point(edge.b)]) {
        edge.section.outlines.push(...vertex, ...edge.normal, ...palette[0], edge.moving);
        if (edge.part) edge.section.outlines.push(...edge.part.travel);
      }
    }
  }
  const door = Number.isFinite(doorMin[0]) ? { min: doorMin, max: doorMax, hinge: [doorMin[0], doorMin[1] + 6] } : null;
  const stride = parts ? 14 : 10;
  function collect(field) {
    const data = new Float32Array(sections.reduce((total, section) => total + section[field].length, 0));
    let offset = 0;
    const ranges = sections.map((section, index) => {
      const values = section[field];
      const first = offset / stride;
      data.set(values, offset);
      offset += values.length;
      return { first, count: values.length / stride, pivot: section.pivot,
        ratio: index === 0 ? 0 : (index === 1 ? 1 : -rotors[0].teeth / section.teeth) };
    });
    return { data, ranges: drive ? ranges : null };
  }
  const faces = collect("faces"), outlines = collect("outlines");
  return { faces: faces.data, outlines: outlines.data, faceRanges: faces.ranges, outlineRanges: outlines.ranges,
    radius, halfBox, center, door, parts, stride };
}

export function prepareGeometry(buffer, palette, articulated, parts, drive) {
  return geometry(unpack(buffer), palette, articulated, parts, drive);
}

if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  self.addEventListener("message", ({ data: { id, args } }) => {
    try {
      const model = prepareGeometry(...args);
      self.postMessage({ id, model }, [model.faces.buffer, model.outlines.buffer]);
    } catch (error) {
      self.postMessage({ id, error: error.message });
    }
  });
}
