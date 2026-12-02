// The cover is a schematic. Its layers stand for concepts, not measured processor activity.
export function icons(name, size = 20) {
  const shapes = {
    book: '<path d="M3 4c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 6v14"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-3 16"/>',
    image:
      '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.3"/><path d="m4 18 5-5 3 2 4-6 4 7"/>',
    video:
      '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
    audio: '<path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/>',
    layers: '<path d="m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    route:
      '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h8"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>',
    tune: '<path d="M4 6h16M4 12h16M4 18h16"/><path d="M8 4v4m8 2v4M9 16v4" stroke-width="3.5"/>',
    play: '<path d="m8 4 12 8-12 8z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    bulb: '<path d="M9 17c0-2-4-4-4-8a7 7 0 1 1 14 0c0 4-4 6-4 8zM9 21h6"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    arrow: '<path d="m9 5 7 7-7 7"/>',
    microscope:
      '<path d="m10 3 4-1 4 9-4 2zM4 21h16M6 17a7 7 0 0 0 13-4M9 14l5-2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    reset: '<path d="M4 5v5h5M5 9a8 8 0 1 1-1 5"/>',
  };
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
    (shapes[name] || shapes.layers) +
    "</svg>"
  );
}
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function ctxFor(canvas, w, h) {
  const r = canvas.getBoundingClientRect(),
    d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(r.width * d);
  canvas.height = Math.round(r.height * d);
  const c = canvas.getContext("2d");
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  return c;
}
export function drawCover(canvas, separation = 0) {
  const c = ctxFor(canvas, 540, 365),
    r = rng(21);
  const p = (u, v, z) => [
    259 + u * 1.14 - v * 1.1,
    244 + u * 0.39 + v * 0.43 - z * (1 + 0.085 * separation),
  ];
  function path(points, stroke, fill, lw = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function dot(point, radius, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(...point, radius, 0, Math.PI * 2);
    c.fill();
  }
  function plate(z, n, top, side, edge, depth = 4) {
    const a = p(-n, -n, z),
      b = p(n, -n, z),
      d = p(-n, n, z),
      e = p(n, n, z);
    path([d, e, p(n, n, z - depth), p(-n, n, z - depth)], edge, side, 0.55);
    path([e, b, p(n, -n, z - depth), p(n, n, z - depth)], edge, side, 0.55);
    path([a, b, e, d], edge, top, 0.95);
  }
  const glow = c.createRadialGradient(255, 163, 0, 255, 163, 229);
  glow.addColorStop(0, "#327c6d55");
  glow.addColorStop(1, "#21554e00");
  c.fillStyle = glow;
  c.fillRect(0, 0, 540, 365);
  const ink = ["#a2f4c6", "#adbbff", "#73ccee"];
  // Orthogonal guide traces and package contacts.
  for (let i = 0; i < 22; i++) {
    let u = -83 + i * 8;
    for (const side of [-1, 1]) {
      path(
        [
          p(u, side * 95, -14),
          p(u, side * 106, -14),
          p(u + side * 12, side * 119, -14),
          p(u + side * 12, side * 140, -14),
        ],
        "#83c5ad38",
        null,
        0.75,
      );
      path(
        [
          p(side * 96, u, -14),
          p(side * 104, u, -14),
          p(side * 114, u + 6, -14),
          p(side * 124, u + 6, -14),
        ],
        "#83c5ad38",
        null,
        0.75,
      );
    }
  }
  plate(-7, 96, "#234a41", "#112e29", "#679482", 10);
  for (let j = 0; j < 23; j++) {
    let t = -86 + j * 7.8;
    path([p(t, 96, -9), p(t, 96, -15)], "#adbb98", null, 2.6);
    path([p(96, t, -9), p(96, t, -15)], "#8da58c", null, 2.5);
  }
  plate(4, 88, "#204b43", "#17352e", "#7b9989", 6);
  for (let i = 0; i < 145; i++) {
    const x = (r() - 0.5) * 158,
      y = (r() - 0.5) * 158;
    path(
      [p(x, y, 5), p(x + 4, y, 5), p(x + 4, y + 3, 5)],
      "#78be995e",
      null,
      0.7,
    );
  }
  for (let a of [-65, 65])
    for (let b of [-65, 65]) {
      path([p(a, b, 8), p(a, b, 135)], "#98dfc448", null, 0.8);
      dot(p(a, b, 7), 2.1, "#baf0cb");
    }
  plate(41, 85, "rgba(81,99,171,.57)", "#414f77", "#a7b8fa", 4);
  for (let i = -75; i < 78; i += 5) {
    path([p(i, -75, 42), p(i, 75, 42)], "#c3ccfc55", null, 0.65);
    path([p(-75, i, 42), p(75, i, 42)], "#c1c5ed44", null, 0.65);
  }
  for (let i = 0; i < 28; i++) {
    let x = Math.floor(r() * 26) * 5 - 65,
      y = Math.floor(r() * 26) * 5 - 65;
    path(
      [p(x, y, 42), p(x + 5, y, 42), p(x + 5, y + 5, 42), p(x, y + 5, 42)],
      null,
      "#b9c2ff90",
    );
  }
  plate(78, 83, "rgba(57,107,99,.65)", "#2f6256", "#88e3bd", 3);
  for (let i = -70; i < 75; i += 8) {
    path(
      [p(-72, i, 79), p(-15, i, 79), p(0, i + 9, 79), p(72, i + 9, 79)],
      "#8fdbbb8a",
      null,
      1,
    );
  }
  plate(116, 82, "rgba(35,84,78,.72)", "#2b544c", "#a1efc88f", 2);
  // An activation field rises out of a flat embedding grid.
  const height = (u, v) =>
    7 +
    39 * Math.exp(-((u + 10) ** 2 / 1250 + (v - 10) ** 2 / 540)) +
    23 * Math.exp(-((u - 34) ** 2 / 560 + (v + 32) ** 2 / 500)) +
    4 * Math.sin((u + v) * 0.05);
  for (let v = -73; v <= 73; v += 3.5) {
    let line = [];
    for (let u = -73; u <= 73; u += 3.5) {
      const h = height(u, v),
        point = p(u, v, 116 + h);
      line.push(point);
      const mix = (v + 73) / 146;
      dot(
        point,
        0.77 + r() * 0.28,
        mix < 0.32 ? "#b7c5ef" : h > 30 ? "#b6f5cf" : "#78cbb4",
      );
    }
    if ((v + 73) % 10.5 === 0) path(line, "#b2edd33d", null, 0.6);
  }
  for (let i = 0; i < 20; i++) {
    const x = (r() - 0.5) * 125,
      y = (r() - 0.5) * 125,
      z = 134 + height(x, y) + r() * 20;
    dot(p(x, y, z), 0.8 + r() * 0.75, ink[i % 3]);
  }
  const labels = [
    { z: 132, u: 52, v: -38, dy: -20, title: "Signals" },
    { z: 49, u: 79, v: -57, dy: 0, title: "Weights" },
    { z: -10, u: 83, v: 13, dy: 36, title: "Silicon" },
  ];
  labels.forEach(({ z, u, v, dy, title }, i) => {
    const q = p(u, v, z),
      ex = 459,
      ey = q[1] + dy;
    path([q, [ex - 22, ey], [ex - 5, ey]], "#88a69a", null, 0.8);
    dot(q, 2, "#a8d9c2");
    c.fillStyle = "#c2d5cc";
    c.font = "12px ui-monospace, monospace";
    c.fillText(title, ex, ey + 4);
  });
}
export function drawThumb(canvas, id) {
  const c = ctxFor(canvas, 240, 106),
    r = rng(45),
    scheme = {
      chat: ["#deebe1", "#22684e"],
      code: ["#e5e5f4", "#56559d"],
      image: ["#f3e5d8", "#a96734"],
      video: ["#dfeaf2", "#3b718b"],
      audio: ["#f2e1e6", "#a74670"],
    },
    [bg, fg] = scheme[id];
  c.fillStyle = bg;
  c.fillRect(0, 0, 240, 106);
  c.fillStyle = fg + "34";
  for (let x = 5; x < 240; x += 9)
    for (let y = 5; y < 106; y += 9) c.fillRect(x, y, 1, 1);
  function line(points, color, width = 1) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  if (id === "chat") {
    const columns = [
      [22, 50],
      [75, 27, 74],
      [127, 15, 47, 88],
      [179, 27, 75],
      [215, 53],
    ].map((a) => a.slice(1).map((y) => [a[0], y]));
    columns.forEach((col, i) => {
      if (i)
        for (const n of col)
          for (const m of columns[i - 1]) line([m, n], fg + "69", 1.1);
    });
    columns.flat().forEach(([x, y], i) => {
      c.beginPath();
      c.arc(x, y, 6 + (i % 3), 0, Math.PI * 2);
      c.fillStyle = i % 3 ? bg : fg;
      c.fill();
      c.strokeStyle = fg;
      c.lineWidth = 1.5;
      c.stroke();
    });
  }
  if (id === "code") {
    for (let i = 0; i < 7; i++) {
      let x = 53 + (i % 4) * 7;
      let y = 18 + i * 11;
      for (let j = 0; j < 3 + (i % 2); j++) {
        let w = 6 + r() * 24;
        c.fillStyle = j % 2 ? fg : fg + "66";
        c.fillRect(x, y, w, 4);
        x += w + 4;
      }
    }
    c.fillStyle = fg;
    c.font = "32px monospace";
    c.fillText("{", 21, 63);
    c.fillText("}", 195, 63);
  }
  if (id === "image") {
    for (let z = 0; z < 17; z++) {
      let linePts = [];
      for (let x = 0; x <= 240; x += 3) {
        let y =
          49 +
          z * 3.4 -
          30 * Math.exp(-((x - 101 + z * 0.5) ** 2) / 800) -
          16 * Math.exp(-((x - 175 - z * 0.9) ** 2) / 650) +
          3 * Math.sin(x / 21 + z * 0.28);
        linePts.push([x, y]);
      }
      line(linePts, fg, 0.95);
    }
    c.beginPath();
    c.arc(165, 24, 8, 0, Math.PI * 2);
    c.strokeStyle = fg;
    c.stroke();
  }
  if (id === "video") {
    for (let i = 0; i < 5; i++) {
      let x = 26 + i * 29,
        y = 32 - i * 2;
      c.fillStyle = bg;
      c.fillRect(x, y, 67, 48);
      c.strokeStyle = fg;
      c.strokeRect(x, y, 67, 48);
      line(
        [
          [x + 4, y + 40],
          [x + 19, y + 23],
          [x + 34, y + 34],
          [x + 48, y + 13],
          [x + 62, y + 34],
        ],
        fg,
      );
      c.beginPath();
      c.arc(x + 17 + i * 4, y + 11, 4, 0, Math.PI * 2);
      c.fillStyle = fg + "99";
      c.fill();
    }
  }
  if (id === "audio") {
    for (let i = 0; i < 76; i++) {
      const x = 6 + i * 3,
        amp =
          4 +
          32 *
            Math.pow(Math.sin(i * 0.065), 2) *
            (0.45 + 0.55 * Math.pow(Math.sin(i * 1.4), 2));
      line(
        [
          [x, 53 - amp],
          [x, 53 + amp],
        ],
        fg,
        1.7,
      );
    }
  }
}

// A short, reversible expansion separates the plates when a pointer explores the diagram.
export function instrumentCover(canvas) {
  const noMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0,
    target = 0,
    frame = 0;
  const paint = () => drawCover(canvas, current);
  function move() {
    current += (target - current) * 0.16;
    paint();
    if (Math.abs(target - current) > 0.003) frame = requestAnimationFrame(move);
    else frame = 0;
  }
  const set = (value) => {
    target = value;
    if (!noMotion.matches && !frame) frame = requestAnimationFrame(move);
  };
  const enter = () => set(1),
    leave = () => set(0);
  canvas.addEventListener("pointerenter", enter);
  canvas.addEventListener("pointerleave", leave);
  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  paint();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener("pointerenter", enter);
    canvas.removeEventListener("pointerleave", leave);
  };
}
