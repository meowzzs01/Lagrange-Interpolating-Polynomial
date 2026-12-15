const MIN_POINTS = 2;
const MAX_POINTS = 6;
const DECIMALS = 6;

// 3 Verified Textbook Sample Cases (6-decimal precision)
const SAMPLES = [
  {
    name: "Sample 1: Quadratic",
    points: [
      { x: 1, y: 2 },
      { x: 2, y: 5 },
      { x: 3, y: 10 },
    ],
    targetX: 2.5,
  },
  {
    name: "Sample 2: ln(2)",
    points: [
      { x: 1, y: 0 },
      { x: 4, y: 1.386294 },
      { x: 6, y: 1.791759 },
    ],
    targetX: 2,
  },
  {
    name: "Sample 3: Velocity",
    points: [
      { x: 10, y: 227.04 },
      { x: 15, y: 362.78 },
      { x: 20, y: 517.35 },
      { x: 22.5, y: 602.97 },
    ],
    targetX: 16,
  },
];

let sampleIndex = 0;
let points = SAMPLES[0].points.map((p) => ({ ...p }));
let chart = null;

// =========================================================
// 1. CORE LAGRANGE ALGORITHM (WRITTEN FROM SCRATCH)
// =========================================================
function lagrangeInterpolate(pts, targetX) {
  let totalSum = 0;
  const steps = [];

  for (let i = 0; i < pts.length; i++) {
    let basis = 1;
    const formulaParts = [];

    // Compute L_i(x) = Product of (x - x_j) / (x_i - x_j) for j != i
    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue;
      basis *= (targetX - pts[j].x) / (pts[i].x - pts[j].x);
      formulaParts.push(`(${targetX} - ${pts[j].x})/(${pts[i].x} - ${pts[j].x})`);
    }

    const termValue = pts[i].y * basis;
    totalSum += termValue;

    steps.push({
      i,
      x: pts[i].x,
      y: pts[i].y,
      basis,
      termValue,
      formula: formulaParts.join(" × "),
    });
  }

  return { result: totalSum, steps };
}

// =========================================================
// 2. INPUT VALIDATION
// =========================================================
function validateAndReadInputs() {
  const rows = document.querySelectorAll("#pointsBody tr");
  const parsed = [];

  for (let i = 0; i < rows.length; i++) {
    const xRaw = rows[i].querySelector(".x-val").value.trim();
    const yRaw = rows[i].querySelector(".y-val").value.trim();

    if (xRaw === "" || yRaw === "") {
      return { error: `Please fill in both x and y for row ${i}.` };
    }

    const x = Number(xRaw);
    const y = Number(yRaw);

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return { error: `Row ${i} must contain valid numbers.` };
    }

    parsed.push({ x, y });
  }

  // Check for duplicate x values (causes division by zero)
  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      if (parsed[i].x === parsed[j].x) {
        return {
          error: `Duplicate x-value found (x = ${parsed[i].x}). All x values must be unique.`,
        };
      }
    }
  }

  const targetRaw = document.getElementById("targetX").value.trim();
  if (targetRaw === "" || !Number.isFinite(Number(targetRaw))) {
    return { error: "Please enter a valid number for target x." };
  }

  return { points: parsed, targetX: Number(targetRaw) };
}

// =========================================================
// 3. UI & DARK-MODE GRAPH RENDERING
// =========================================================
function renderTable() {
  const tbody = document.getElementById("pointsBody");
  tbody.innerHTML = "";

  points.forEach((pt, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${idx}</strong></td>
      <td><input type="number" step="any" class="x-val" value="${pt.x}" /></td>
      <td><input type="number" step="any" class="y-val" value="${pt.y}" /></td>
      <td>
        ${
          points.length > MIN_POINTS
            ? `<button type="button" class="del-btn" data-idx="${idx}" title="Remove">&times;</button>`
            : ""
        }
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll(".del-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      points.splice(Number(btn.dataset.idx), 1);
      renderTable();
      solve();
    });
  });

  document.getElementById("pointCount").textContent = `${points.length} / ${MAX_POINTS} points`;
  document.getElementById("addBtn").disabled = points.length >= MAX_POINTS;
}

function solve() {
  const errorBox = document.getElementById("errorBox");
  const data = validateAndReadInputs();

  if (data.error) {
    errorBox.textContent = data.error;
    errorBox.classList.remove("hidden");
    return;
  }

  errorBox.classList.add("hidden");
  points = data.points;
  const targetX = data.targetX;

  const { result, steps } = lagrangeInterpolate(points, targetX);

  document.getElementById("resultLabel").textContent = `Interpolated Value P(${targetX})`;
  document.getElementById("finalAnswer").textContent = result.toFixed(DECIMALS);

  const xs = points.map((p) => p.x);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const rangeNote = document.getElementById("rangeNote");

  if (targetX >= minX && targetX <= maxX) {
    rangeNote.textContent = `Interpolation (within [${minX}, ${maxX}])`;
    rangeNote.classList.remove("warn");
  } else {
    rangeNote.textContent = `Extrapolation (outside [${minX}, ${maxX}])`;
    rangeNote.classList.add("warn");
  }

  const stepsBody = document.getElementById("stepsBody");
  stepsBody.innerHTML = "";

  steps.forEach((s) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>L<sub>${s.i}</sub>(${targetX})</strong></td>
      <td>(${s.x}, ${s.y})</td>
      <td>
        <strong>${s.basis.toFixed(DECIMALS)}</strong>
        <span class="formula-sub">${s.formula}</span>
      </td>
      <td><strong>${s.termValue.toFixed(DECIMALS)}</strong></td>
    `;
    stepsBody.appendChild(tr);
  });

  drawChart(points, targetX, result);
}

function drawChart(pts, targetX, targetY) {
  const ctx = document.getElementById("lagrangeChart").getContext("2d");

  const allX = [...pts.map((p) => p.x), targetX];
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const pad = (maxX - minX || 2) * 0.15;

  const start = minX - pad;
  const end = maxX + pad;
  const curvePts = [];

  for (let i = 0; i <= 80; i++) {
    const x = start + ((end - start) * i) / 80;
    const y = lagrangeInterpolate(pts, x).result;
    curvePts.push({ x, y });
  }

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Target P(x)",
          data: [{ x: targetX, y: targetY }],
          backgroundColor: "#f43f5e",
          borderColor: "#ffffff",
          borderWidth: 2,
          pointRadius: 7,
        },
        {
          label: "Data Points",
          data: pts,
          backgroundColor: "#ffffff",
          borderColor: "#ec4899",
          borderWidth: 2,
          pointRadius: 5,
        },
        {
          label: "Lagrange Curve",
          data: curvePts,
          type: "line",
          borderColor: "#ec4899",
          borderWidth: 2.5,
          pointRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: "#d4d4d8", font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const pt = context.parsed;
              return `${context.dataset.label}: (${pt.x.toFixed(DECIMALS)}, ${pt.y.toFixed(DECIMALS)})`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "x", color: "#a1a1aa" },
          ticks: { color: "#a1a1aa" },
          grid: { color: "#27272a" },
        },
        y: {
          title: { display: true, text: "P(x)", color: "#a1a1aa" },
          ticks: { color: "#a1a1aa" },
          grid: { color: "#27272a" },
        },
      },
    },
  });
}

// =========================================================
// 4. EVENT LISTENERS
// =========================================================
document.getElementById("addBtn").addEventListener("click", () => {
  if (points.length >= MAX_POINTS) return;
  const last = points[points.length - 1];
  points.push({ x: last.x + 1, y: last.y + 2 });
  renderTable();
  solve();
});

document.getElementById("sampleBtn").addEventListener("click", () => {
  sampleIndex = (sampleIndex + 1) % SAMPLES.length;
  const current = SAMPLES[sampleIndex];

  points = current.points.map((p) => ({ ...p }));
  document.getElementById("targetX").value = current.targetX;
  document.getElementById("sampleBtn").textContent = current.name;

  renderTable();
  solve();
});

document.getElementById("clearBtn").addEventListener("click", () => {
  points = [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ];
  document.getElementById("targetX").value = 0.5;
  document.getElementById("sampleBtn").textContent = "Load Sample";
  sampleIndex = -1;
  renderTable();
  solve();
});

document.getElementById("solveBtn").addEventListener("click", solve);

renderTable();
solve();