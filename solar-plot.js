const pad = { left: 40, right: 16, top: 14, bottom: 30 };
const mix = (from, to, amount) => from + (to - from) * amount;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function monthAt(canvas, clientX, monthCount) {
  const { left, width } = canvas.getBoundingClientRect();
  const fraction = (clientX - left - pad.left) / (width - pad.left - pad.right);
  return clamp(Math.round(fraction * (monthCount - 1)), 0, monthCount - 1);
}

export function drawSolarPlot(canvas, chart, months, cursor, selected) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width <= pad.left + pad.right || height <= pad.top + pad.bottom) return;
  const style = getComputedStyle(canvas);
  const surface = style.getPropertyValue("--surface").trim();
  const lineColor = style.getPropertyValue("--link").trim();
  // The first measurement can run before WebKit applies the stylesheet. ResizeObserver redraws once it does.
  if (!surface || !lineColor) return;
  const density = Math.min(window.devicePixelRatio || 1, 2.5);
  const pixelsWide = Math.round(width * density);
  const pixelsHigh = Math.round(height * density);
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const ink = style.getPropertyValue("--muted").trim();
  const rule = style.getPropertyValue("--rule").trim();
  const secondColor = style.getPropertyValue("--solar-array").trim();
  const last = months.length - 1;
  const right = width - pad.right;
  const floor = height - pad.bottom;
  const step = (right - pad.left) / last;
  const [min, tickMax] = [chart.ticks[0], chart.ticks.at(-1)];
  const x = index => pad.left + index * step;
  const y = value => floor - (value - min) / (tickMax - min) * (floor - pad.top);
  const end = clamp(cursor, 0, last);

  ctx.font = "11px " + style.getPropertyValue("--body");
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.fillStyle = ink;
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  for (const tick of chart.ticks) {
    const row = y(tick);
    ctx.fillText(String(tick), pad.left - 9, row);
    ctx.beginPath();
    ctx.moveTo(pad.left, row);
    ctx.lineTo(right, row);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  const cadence = width < 380 ? 3 : width < 570 ? 2 : 1;
  months.forEach((month, index) => {
    if ((index % cadence === 0 && index <= last - (cadence > 1 ? 2 : 0)) || index === last) {
      ctx.fillText(month.slice(0, 3), x(index), floor + 16);
    }
  });

  if (chart.reference !== undefined) {
    ctx.strokeStyle = secondColor;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(pad.left, y(chart.reference));
    ctx.lineTo(right, y(chart.reference));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (selected !== null) {
    ctx.strokeStyle = lineColor;
    ctx.globalAlpha = .42;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x(selected), pad.top);
    ctx.lineTo(x(selected), floor);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // The curve hits every reported month. Its control points keep each segment within its two measured values.
  function trace(values, start, direction, connect = false) {
    ctx[connect ? "lineTo" : "moveTo"](x(start), y(values[start]));
    for (let index = start + direction; index >= 0 && index <= last; index += direction) {
      const previous = index - direction;
      const third = step * direction / 3;
      ctx.bezierCurveTo(x(previous) + third, y(values[previous]),
        x(index) - third, y(values[index]), x(index), y(values[index]));
    }
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(pad.left - 6, 0, x(end) - pad.left + 6 + (end === last ? 6 : 0), height);
  ctx.clip();
  ctx.beginPath();
  if (chart.secondary) {
    trace(chart.secondary, 0, 1);
    trace(chart.values, last, -1, true);
    ctx.fillStyle = secondColor;
    ctx.globalAlpha = .23;
  } else {
    trace(chart.values, 0, 1);
    ctx.lineTo(right, floor);
    ctx.lineTo(pad.left, floor);
    const shade = ctx.createLinearGradient(0, pad.top, 0, floor);
    shade.addColorStop(0, lineColor);
    shade.addColorStop(1, surface);
    ctx.fillStyle = shade;
    ctx.globalAlpha = .19;
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (chart.secondary) {
    ctx.beginPath();
    trace(chart.secondary, 0, 1);
    ctx.strokeStyle = secondColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  trace(chart.values, 0, 1);
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.fillStyle = lineColor;
  for (let index = 0; index <= Math.floor(end); index++) {
    ctx.beginPath();
    ctx.arc(x(index), y(chart.values[index]), 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const focus = selected ?? end;
  const segment = Math.floor(focus);
  const offset = focus - segment;
  const value = mix(chart.values[segment], chart.values[Math.min(last, segment + 1)], offset * offset * (3 - 2 * offset));
  ctx.beginPath();
  ctx.arc(x(focus), y(value), 4.5, 0, Math.PI * 2);
  ctx.fillStyle = lineColor;
  ctx.fill();
  ctx.strokeStyle = surface;
  ctx.lineWidth = 2;
  ctx.stroke();
}
