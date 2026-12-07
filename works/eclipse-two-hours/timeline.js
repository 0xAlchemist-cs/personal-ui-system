const $ = (id) => document.getElementById(id);
const pad = (hour) => String(hour).padStart(2, "0");
const interval = (start) => `${pad(start)}:00–${pad(start + 1)}:00`;
const plotMaxMW = 30_000;
const format = new Intl.NumberFormat("en-US");
const mw = (value) => format.format(value);
const signed = (value) => value === 0 ? "0" : `${value > 0 ? "+" : "−"}${mw(Math.abs(value))}`;
const baseline = $("baseline");
const columns = $("columns");
const table = $("record-table").tBodies[0];

baseline.innerHTML = hours.map(({start}, i) => `<option value="${i}">${interval(start)}</option>`).join("");
columns.innerHTML = hours.map(({start, solar, gas}, i) => `
  <label class="column">
    <input type="radio" name="comparison-hour" value="${i}"
      aria-label="${interval(start)}，太阳能 ${mw(solar)} MW，天然气 ${mw(gas)} MW">
    <span class="cell" aria-hidden="true">
      <i class="trace solar" style="--at:${100 * solar / plotMaxMW}%"></i>
      <i class="trace gas" style="--at:${100 * gas / plotMaxMW}%"></i>
    </span>
    <span class="plot-tab" aria-hidden="true">
      <span>${pad(start)}–${pad(start + 1)}</span>
      <span class="badge badge-a" hidden>A</span><span class="badge badge-b" hidden>B</span>
    </span>
  </label>`).join("");
table.innerHTML = hours.map(({start, solar, gas, line}) => `
  <tr>
    <th scope="row"><span class="row-label">${interval(start)}
      <span class="badge badge-a" hidden>A</span><span class="badge badge-b" hidden>B</span>
    </span></th>
    <td>${mw(solar)}</td><td>${mw(gas)}</td><td>${line}</td>
  </tr>`).join("");
const radios = Array.from(columns.querySelectorAll("input"));
baseline.value = "1";
radios[2].checked = true;

function renderComparison() {
  const aIndex = Number(baseline.value);
  const bIndex = radios.findIndex((radio) => radio.checked);
  const a = hours[aIndex];
  const b = hours[bIndex];

  for (let i = 0; i < hours.length; i++) {
    for (const node of [columns.children[i], table.rows[i]]) {
      node.classList.toggle("is-a", i === aIndex);
      node.classList.toggle("is-b", i === bIndex);
      node.querySelector(".badge-a").hidden = i !== aIndex;
      node.querySelector(".badge-b").hidden = i !== bIndex;
    }
  }

  $("active-hour").textContent = interval(b.start);
  $("compare-context").textContent = `A ${interval(a.start)}；B ${interval(b.start)}。`;
  for (const fuel of ["solar", "gas"]) {
    $(`${fuel}-delta`).textContent = signed(b[fuel] - a[fuel]);
    $(`${fuel}-values`).textContent = `${mw(a[fuel])} → ${mw(b[fuel])}`;
  }
  $("record-selection").textContent =
    `小时终点：A ${a.utc} UTC（原行 ${a.line}）；B ${b.utc} UTC（原行 ${b.line}）`;
}

baseline.addEventListener("change", renderComparison);
columns.addEventListener("change", renderComparison);
renderComparison();
