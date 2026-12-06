// Each drawing uses logical coordinates so drag, keyboard, and resize share a view.
function drawing(id, width, height, paint) {
  const canvas = document.getElementById(id);
  function redraw() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = Math.min(canvas.width / width, canvas.height / height);
    ctx.setTransform(
      scale,
      0,
      0,
      scale,
      (canvas.width - width * scale) / 2,
      (canvas.height - height * scale) / 2,
    );
    paint(ctx);
  }
  new ResizeObserver(redraw).observe(canvas);
  redraw();
  return redraw;
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) =>
    index ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
  );
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function label(ctx, value, x, y, color) {
  ctx.font = "10px monospace";
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

let rotation = -0.35;
function paintLinkage(ctx) {
  const centers = [
    [139, 144],
    [262, 141],
    [373, 123],
  ];
  const colors = [
    [179, 190, 183],
    [239, 122, 60],
    [192, 201, 195],
  ];
  const tilt = 0.62;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  // Orthographic camera. Depth-sort triangles from the three original FreeCAD solids.
  const triangles = [];
  linkageParts.forEach(({ v, f }, index) => {
    const points = v.map(([x, y, z]) => {
      const horizontal = x * cos - y * sin;
      const depth = x * sin + y * cos;
      const up = z * 0.91 + depth * 0.41;
      return [
        centers[index][0] +
          1.76 * (horizontal * Math.cos(tilt) + up * Math.sin(tilt)),
        centers[index][1] +
          1.76 * (horizontal * Math.sin(tilt) - up * Math.cos(tilt)),
        depth * 0.91 - z * 0.41,
      ];
    });
    for (const [ia, ib, ic] of f) {
      const a = points[ia],
        b = points[ib],
        c = points[ic];
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2];
      const vx = c[0] - a[0],
        vy = c[1] - a[1],
        vz = c[2] - a[2];
      const nx = uy * vz - uz * vy,
        ny = uz * vx - ux * vz,
        nz = ux * vy - uy * vx;
      const normal = Math.hypot(nx, ny, nz);
      if (!normal) continue;
      const light =
        0.57 + 0.53 * Math.abs((-0.42 * nx - 0.55 * ny + 0.72 * nz) / normal);
      const fill =
        "rgb(" +
        colors[index]
          .map((channel) => Math.min(255, Math.round(channel * light)))
          .join(",") +
        ")";
      triangles.push({ a, b, c, depth: a[2] + b[2] + c[2], fill });
    }
  });
  ctx.setLineDash([3, 5]);
  line(
    ctx,
    [
      [65, 218],
      [413, 85],
    ],
    "#7d8c84",
    0.8,
  );
  ctx.setLineDash([]);
  for (const { a, b, c, fill } of triangles.sort((a, b) => a.depth - b.depth)) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
  line(
    ctx,
    [
      [112, 171],
      [78, 161],
      [40, 161],
    ],
    "#a6b3ac",
    0.7,
  );
  label(ctx, "LOWER LINK", 37, 153, "#d7ded7");
  line(
    ctx,
    [
      [276, 117],
      [302, 65],
      [346, 65],
    ],
    "#d38b63",
    0.7,
  );
  label(ctx, "UPPER LINK", 301, 57, "#f6ab79");
  line(
    ctx,
    [
      [371, 141],
      [391, 177],
      [436, 177],
    ],
    "#a6b3ac",
    0.7,
  );
  label(ctx, "HEAD", 407, 169, "#d7ded7");
  line(
    ctx,
    [
      [37, 218],
      [37, 237],
      [56, 237],
    ],
    "#a5b3aa",
  );
  line(
    ctx,
    [
      [37, 237],
      [25, 244],
    ],
    "#d48559",
  );
  label(ctx, "Z", 33, 214, "#a5b3aa");
  label(ctx, "X", 59, 240, "#a5b3aa");
}
const renderArm = drawing("arm", 480, 260, paintLinkage);
const arm = document.getElementById("arm");
let dragStart = null;
function turn(amount) {
  rotation += amount;
  renderArm();
}
arm.addEventListener("pointerdown", (event) => {
  if (dragStart || event.button !== 0) return;
  dragStart = { x: event.clientX, angle: rotation, id: event.pointerId };
  arm.setPointerCapture(event.pointerId);
});
arm.addEventListener("pointermove", (event) => {
  if (dragStart?.id !== event.pointerId) return;
  rotation = dragStart.angle + (event.clientX - dragStart.x) * 0.018;
  renderArm();
});
arm.addEventListener("lostpointercapture", () => {
  dragStart = null;
});
arm.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  turn(event.key === "ArrowLeft" ? -0.28 : 0.28);
});
document
  .querySelectorAll("[data-turn]")
  .forEach((button) =>
    button.addEventListener("click", () =>
      turn(Number(button.dataset.turn) * 0.32),
    ),
  );
document.querySelector(".viewtools").hidden = false;

drawing("route", 320, 160, (ctx) => {
  // Plot redNear's second spike waypoints in field coordinates.
  const plot = ([x, y]) => [(x - 85) * 5 + 52, 152 - (y - 50) * 2.55];
  for (let x = -160; x < 500; x += 17)
    line(
      ctx,
      [
        [x, -60],
        [x, 220],
      ],
      "#c1cdbf",
      0.6,
    );
  for (let y = -60; y < 240; y += 17)
    line(
      ctx,
      [
        [-160, y],
        [500, y],
      ],
      "#c1cdbf",
      0.6,
    );
  const path = [
    [112, 98],
    [120, 94],
    [120, 87],
    [98, 84],
    [98, 53],
    [104, 58],
    [125.5, 57],
    [107, 66],
    [88, 80],
  ].map(plot);
  ctx.setLineDash([5, 4]);
  line(ctx, path, "#5b7261", 1.8);
  ctx.setLineDash([]);
  path.forEach(([x, y]) => {
    ctx.fillStyle = "#55705f";
    ctx.fillRect(x - 2, y - 2, 4, 4);
  });
  const [x, y] = plot([104, 58]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.28);
  ctx.fillStyle = "#607668";
  ctx.fillRect(-21, -17, 42, 34);
  ctx.strokeStyle = "#253b30";
  ctx.strokeRect(-21, -17, 42, 34);
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      ctx.fillStyle = "#283c32";
      ctx.fillRect(side * 21 - 3, end * 10 - 6, 6, 12);
    }
  ctx.fillStyle = "#d67c44";
  ctx.beginPath();
  ctx.arc(4, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  line(
    ctx,
    [
      [4, 0],
      [25, 0],
    ],
    "#faf4dc",
    3,
  );
  ctx.restore();
  label(ctx, "X / Y", 260, 24, "#546c5d");
});

let terrainAngle = 0.45;
const terrain = drawing("lunar", 320, 160, (ctx) => {
  function point(x, y) {
    const dx = x - 0.17,
      dy = y + 0.1;
    const radius = Math.hypot(dx, dy);
    const height =
      29 * Math.exp(-((radius - 0.48) ** 2) / 0.014) -
      17 * Math.exp(-(radius ** 2) / 0.14) +
      3 * Math.sin(x * 11 + y * 5) * Math.cos(y * 8);
    const u = x * Math.cos(terrainAngle) - y * Math.sin(terrainAngle);
    const v = x * Math.sin(terrainAngle) + y * Math.cos(terrainAngle);
    return [160 + u * 108, 92 + v * 40 - height, v];
  }
  const pieces = [];
  for (let i = -13; i < 13; i++)
    for (let j = -13; j < 13; j++) {
      const corners = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([x, y]) => point(x / 13, y / 13));
      pieces.push({ corners, z: corners.reduce((sum, p) => sum + p[2], 0) });
    }
  for (const { corners } of pieces.sort((a, b) => a.z - b.z)) {
    ctx.beginPath();
    corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = "#293a3b";
    ctx.fill();
    ctx.strokeStyle = "#91a89f";
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }
});
const orbit = document.getElementById("orbit");
orbit.hidden = false;
orbit.addEventListener("click", () => {
  terrainAngle += Math.PI / 6;
  terrain();
});
const filters = document.querySelector(".filters");
filters.hidden = false;
filters.addEventListener("click", (event) => {
  const choice = event.target.closest("button");
  if (!choice) return;
  filters
    .querySelectorAll("button")
    .forEach((button) =>
      button.setAttribute("aria-pressed", String(button === choice)),
    );
  let count = 0;
  document.querySelectorAll("article[data-category]").forEach((card) => {
    card.hidden =
      choice.dataset.filter !== "All" &&
      choice.dataset.filter !== card.dataset.category;
    if (!card.hidden) count++;
  });
  const otherWork = document.querySelector(".other-work");
  otherWork.hidden = choice.dataset.filter === "Robotics";
  document.getElementById("count").textContent =
    count + (otherWork.hidden ? 0 : 2) + " projects shown";
});
