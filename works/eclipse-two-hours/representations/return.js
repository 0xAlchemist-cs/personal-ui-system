if (typeof hours === "undefined") {
  document.getElementById("data-error").hidden = false;
} else {
  const [start, turn, end] = hours.slice(1, 4);
  const states = [start, turn, end];
  const number = new Intl.NumberFormat("en-US");
  const fmt = (n) => number.format(n).replace("-", "−");
  const signed = (n) => n > 0 ? `+${fmt(n)}` : fmt(n);
  const interval = ({start}) => `${start}:00–${start + 1}:00`;
  const scaleLimit = 10_000;
  const x = (delta) => (1 + delta / scaleLimit) * 50;
  const left = (a, b) => `${Math.min(x(a), x(b))}%`;
  const span = (a, b) => `${Math.abs(x(b) - x(a))}%`;

  document.getElementById("hours").innerHTML = states.map((row, i) => `
    <li><span>${["起点", "下探后", "回升后"][i]}</span><strong>${interval(row)}</strong></li>`).join("");
  document.getElementById("audit-rows").innerHTML = states.map((row) => `
    <tr><th scope="row">${interval(row)}</th><td>${fmt(row.solar)}</td><td>${fmt(row.gas)}</td><td>${row.line}</td></tr>`).join("");

  const fuels = [["solar", "太阳能"], ["gas", "天然气"]].map(([key, label]) => {
    const [a, b, c] = states.map((row) => row[key]);
    return {key, label, a, b, c, out: b - a, back: c - b, rest: c - a};
  });
  document.getElementById("tracks").innerHTML = fuels.map(({key, label, out, back, rest}) => `
    <section class="fuel ${key}" aria-label="${label}">
      <header class="fuel-head">
        <h2>${label}</h2>
        <p class="residue">回升后较起点 <strong>${signed(rest)}</strong><small>MW</small></p>
      </header>
      <div class="track" aria-hidden="true" style="--turn:${x(out)}%;--miss-from:${left(0, rest)};--miss-span:${span(0, rest)}">
        <i class="miss"></i><i class="origin"></i><i class="turn"></i>
        <i class="arrow ${out < 0 ? "less" : ""}" style="--from:${left(0, out)};--span:${span(0, out)}"></i>
        <i class="arrow back ${back < 0 ? "less" : ""}" style="--from:${left(out, rest)};--span:${span(out, rest)}"></i>
      </div>
      <p class="legs">
        <span><i aria-hidden="true"></i>下探段 <b>${signed(out)}</b> MW</span>
        <span><i aria-hidden="true"></i>回升段 <b>${signed(back)}</b> MW</span>
      </p>
    </section>`).join("");
  document.getElementById("equations").innerHTML = fuels.map(({label, a, b, c, out, back, rest}) => `
    <div>
      <dt>${label} · MW</dt>
      <dd><span>下探段</span><code>${fmt(b)} − ${fmt(a)} = ${signed(out)}</code></dd>
      <dd><span>回升段</span><code>${fmt(c)} − ${fmt(b)} = ${signed(back)}</code></dd>
      <dd><span>余差</span><code>${fmt(c)} − ${fmt(a)} = ${signed(rest)}</code></dd>
    </div>`).join("");
  document.getElementById("return-view").hidden = false;
}
