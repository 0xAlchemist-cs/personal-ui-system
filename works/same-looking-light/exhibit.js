"use strict";

const el = (id) => document.getElementById(id);
const wave = el("wave");
const lookup = el("lookup-wave");
const numericRows = sourceRows.map((row) => row.map(Number));
const scale = recipe.lights.map((_, i) =>
  100 / numericRows.reduce((sum, row) => sum + row[i] * row[5], 0)
);
const shares = recipe.shares.map(Number);
const spectra = numericRows.map((row) => [
  row[0] * scale[0],
  shares.reduce((sum, w, i) => sum + w * row[i + 1] * scale[i + 1], 0),
]);
const [lo, hi] = recipe.passband;
const last = recipe.start + sourceRows.length - 1;
const fixed = (n) => n.toFixed(3);
const recordCells = Array.from({ length: 7 }, (_, i) => el("raw" + i));

const full = [[0, 0, 0], [0, 0, 0]];
const band = [[0, 0, 0], [0, 0, 0]];
for (const [i, row] of numericRows.entries()) {
  const nm = recipe.start + i;
  for (const beam of [0, 1]) {
    for (const channel of [0, 1, 2]) {
      const term = spectra[i][beam] * row[channel + 4];
      full[beam][channel] += term;
      if (nm >= lo && nm <= hi) band[beam][channel] += term;
    }
  }
}

document.querySelectorAll(".patch").forEach((patch, beam) => {
  patch.style.backgroundColor = "color(xyz-d65 " + full[beam].map(
    (v) => (v * recipe.displayScale).toFixed(8)
  ).join(" ") + ")";
});

const chart = el("chart");
const grid = el("grid");
const cursor = el("cursor");
const dots = [el("dot-a"), el("dot-b")];
let plotWidth, plotHeight;
const left = 31, plotTop = 9;
const max = Math.ceil(Math.max(...spectra.flat()));
const pointX = (nm) => left + (nm - recipe.start) / (last - recipe.start) * plotWidth;
const pointY = (value) => plotTop + (1 - value / max) * plotHeight;

function updateCursor() {
  const nm = wave.valueAsNumber;
  const [a, b] = spectra[nm - recipe.start];
  const x = pointX(nm);
  cursor.setAttribute("x1", x);
  cursor.setAttribute("x2", x);
  cursor.setAttribute("y1", plotTop);
  cursor.setAttribute("y2", plotTop + plotHeight);
  for (const [i, value] of [a, b].entries()) {
    dots[i].setAttribute("cx", x);
    dots[i].setAttribute("cy", pointY(value));
  }
  el("wave-number").value = nm;
  el("level-a").textContent = fixed(a);
  el("level-b").textContent = fixed(b);
  el("jump-wave").textContent = nm;
  wave.setAttribute("aria-valuetext", nm + " 纳米，A " + fixed(a) + "，B " + fixed(b));
}

function drawChart() {
  const { width, height } = chart.getBoundingClientRect();
  plotWidth = width - left - 20;
  plotHeight = height - plotTop - 23;
  chart.setAttribute("viewBox", "0 0 " + width + " " + height);
  const xTicks = width < 400 ? [380, 480, 580, 680, 780] : [380, 430, 480, 530, 580, 630, 680, 730, 780];
  // All interpolated markup below comes from fixed numeric axes, not form values or CSV text.
  grid.innerHTML = Array.from({ length: max + 1 }, (_, value) => {
    const y = pointY(value);
    return '<line class="gridline" x1="' + left + '" x2="' + pointX(last) + '" y1="' + y + '" y2="' + y + '"/>' +
      '<text x="' + (left - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + value + '</text>';
  }).join("") + xTicks.map((nm) => {
    const x = pointX(nm);
    const y = pointY(0);
    return '<line class="gridline" x1="' + x + '" x2="' + x + '" y1="' + plotTop + '" y2="' + y + '"/>' +
      '<text x="' + x + '" y="' + (y + 19) + '" text-anchor="middle">' + nm + '</text>';
  }).join("");
  for (const [i, id] of ["line-a", "line-b"].entries()) {
    el(id).setAttribute("d", spectra.map((row, index) =>
      (index === 0 ? "M" : "L") + pointX(recipe.start + index).toFixed(2) + " " + pointY(row[i]).toFixed(2)
    ).join(" "));
  }
  updateCursor();
}
new ResizeObserver(drawChart).observe(chart);
wave.addEventListener("input", updateCursor);

const distance = (xyz) => Math.max(...xyz[0].map((v, i) => Math.abs(v - xyz[1][i])));
const tolerance = 1e-8;
function updateResult() {
  const filtered = document.querySelector('[name="pass"]:checked').value === "band";
  const xyz = filtered ? band : full;
  el("condition").textContent = filtered ? "滤片 · 620–650 nm" : "整束光 · 380–780 nm";
  for (const [beam, prefix] of ["a", "b"].entries()) {
    for (const [channel, suffix] of ["x", "y", "z"].entries()) {
      el(prefix + suffix).textContent = fixed(xyz[beam][channel]);
    }
  }
  el("result-note").textContent = filtered
    ? "读数不再匹配。X、Y 的差别更大，Z 也不相同。"
    : (distance(full) < tolerance ? "在本例设定的数值容差内匹配。" : "没有达到本例的数值容差。") +
      "本例比较三列的最大绝对差，容差为 10⁻⁸；这不是肉眼辨色阈值。";
}
document.querySelectorAll('[name="pass"]').forEach((radio) => radio.addEventListener("change", updateResult));

function showRecord(nm) {
  const i = nm - recipe.start;
  lookup.value = nm;
  wave.value = nm;
  el("record-wave").textContent = nm;
  el("row-id").textContent = "LED 表第 " + (i + 1) + " 行 · 配色表第 " + (nm - 360 + 1) + " 行（从 1 起）";
  recordCells.forEach((cell, column) => { cell.textContent = sourceRows[i][column]; });
  el("row-boundary").textContent = "这一行只给出 " + nm + " nm 的计算输入。它可以核查光谱的一处，不能单独检验整束光的 XYZ。";
  el("a-term").textContent = sourceRows[i][0] + " × " + scale[0].toFixed(8) + " ≈ " + fixed(spectra[i][0]);
  const additions = sourceRows[i].slice(1, 4).map((value, j) =>
    value + " × " + (scale[j + 1] * shares[j]).toFixed(8)
  );
  el("b-term").textContent = additions.join(" + ") + " ≈ " + fixed(spectra[i][1]);
  updateCursor();
}
el("lookup").addEventListener("submit", (event) => {
  event.preventDefault();
  showRecord(lookup.valueAsNumber);
});
el("to-record").addEventListener("click", () => showRecord(wave.valueAsNumber));
drawChart();
showRecord(lookup.valueAsNumber);
updateResult();
