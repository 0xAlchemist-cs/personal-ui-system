"use strict";
const $ = id => document.getElementById(id);
const jq = selector => [...document.querySelectorAll(selector)];
const { plates, sites, records, outline, unknown, specimen, cameras } = SCENE;
const scene = $("art");
const stops = $("stops");
const pointButtons = jq("[data-site]");
const clockTypes = jq(".clock");
const media = matchMedia("(max-width: 820px)");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let time = plates.length - 1;
let site = 0;
let returnTo;

const folio = index => String(index + 1).padStart(2, "0");
const footprintMarkup = outline.map(d => `<path class="footprints" d="${d}" fill-rule="evenodd"/>`).join("");
$("footprints").innerHTML = footprintMarkup;
$("unmodeled").innerHTML = unknown.map(d => `<path class="missing-shape" d="${d}" fill-rule="evenodd"/>`).join("");
stops.innerHTML = plates.map((plate,index) => `<button type="button" class="time-stop" data-time="${index}" aria-label="${plate.hour} 纽约夏令时">${plate.hour}<span aria-hidden="true">${folio(index)}</span></button>`).join("");
const timeButtons = [...stops.children];

// Let the printed point and its native hit target share one geographic registration.
function reframe() {
  const [x,y,w,h] = cameras[Number(media.matches)];
  scene.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  const offsets = [[-12,-16],[21,-9],[12,73]];
  const pinPositions = sites.map(({xy:[px,py]},i) => [px+offsets[i][0],py+offsets[i][1]]);
  [...pinPositions,offsets[2]].forEach(([px,py],i) => {
    const button = [...pointButtons,$("inspect-unknown")][i];
    button.style.setProperty("--x", `${(px-x)/w*100}%`);
    button.style.setProperty("--y", `${(py-y)/h*100}%`);
  });
  $("specimen-leader").setAttribute("d", `M20 48L${offsets[2].join(",")}`);
  $("scale-bar").style.width = `${scene.parentElement.clientWidth*50/w}px`;
  $("site-leaders").innerHTML = sites.map(({xy:[px,py]},i) => {
    const [bx,by] = pinPositions[i];
    return `<path class="site-leader${i===site?" chosen":""}" d="M${px} ${py}L${bx} ${by}"/>
      <circle class="site-leader${i===site?" chosen":""}" cx="${px}" cy="${py}" r="3.25"/>`;
  }).join("");
}
new ResizeObserver(reframe).observe(scene.parentElement);
media.addEventListener("change", reframe);

function coordinates({lat,lon}) {
  return `${lat.toFixed(6)}°N, ${Math.abs(lon).toFixed(6)}°W`;
}

function typeset(newTime = false) {
  const plate = plates[time];
  const point = sites[site];
  const { hits, edge } = plate.readings[site];
  if (newTime || !$("ink-shape").hasAttribute("d")) {
    $("ink-shape").setAttribute("d", plate.ink);
    $("ink-mask").setAttribute("d", plate.ink);
    clockTypes.forEach(el => { el.textContent = plate.hour; });
    $("folio").textContent = folio(time);
    $("print-type").getAnimations().forEach(anim => anim.cancel());
    if (newTime && !reduce.matches) {
      const [x,y] = plate.sun.map(n => n*18);
      $("print-type").animate([{transform:`translate(${x}px,${y}px)`,opacity:.18},{transform:"translate(0,0)",opacity:1}], {duration:330,easing:"ease-out"});
    }
  }
  timeButtons.forEach((el,i) => {
    el.setAttribute("aria-pressed", i===time);
    el.tabIndex = i===time ? 0 : -1;
  });
  pointButtons.forEach((el,i) => el.setAttribute("aria-pressed", i===site));
  jq(".site-leader").forEach((el,i) => el.classList.toggle("chosen", Math.floor(i/2)===site));
  $("site-letter").textContent = point.id;
  $("site-name").textContent = point.name;
  $("read-time").textContent = plate.hour;
  $("read-time").dateTime = `${SCENE.date}T${plate.hour}:00-04:00`;
  $("sample-result").textContent = hits.length ? "影子印到了这里。" : "未命中已建模建筑";
  $("sample-result").classList.toggle("miss", !hits.length);
  $("sample-source").textContent = [
    hits.length ? `命中 ${hits.length} 栋已建模建筑` : `太阳高度角 ${plate.alt.toFixed(1)}°`,
    ...(edge ? ["低角度射线越界，裁片外不完备"] : [])
  ].join(" · ");
  $("trace-label").textContent = hits.length ? "沿光线找建筑" : "查看这次查验";
  $("visit-line").textContent = `我想在夏至前后当地 ${plate.hour} 到布莱恩特公园 ${point.id} 点，${hits.length ? "看建筑影边是否越过脚下。" : "看此处有没有模型没画出的遮挡。"}`;
  $("visit-position").textContent = `${point.name} · ${coordinates(point)}`;
}

function pickTime(index) {
  if (time === index) return;
  time = index;
  typeset(true);
}
stops.addEventListener("click", event => {
  const button = event.target.closest("[data-time]");
  if (button) pickTime(Number(button.dataset.time));
});
stops.addEventListener("keydown", event => {
  const index = {ArrowLeft:Math.max(0,time-1), ArrowRight:Math.min(plates.length-1,time+1), Home:0, End:plates.length-1}[event.key];
  if (index === undefined) return;
  event.preventDefault();
  pickTime(index);
  timeButtons[time].focus();
});
pointButtons.forEach((button,i) => button.addEventListener("click", () => {
  if (site === i) return;
  site = i;
  typeset();
}));

const dialog = $("evidence");
const method = $("method");

function traceDiagram(plate,point,record,hit) {
  const [px,py] = point.xy;
  const [tx,ty] = hit.xy;
  const [a,b,c,d] = record.bounds;
  const left = Math.min(a,px)-22, top = Math.min(b,py)-20;
  const width = Math.max(c,px)-left+23, height = Math.max(d,py)-top+20;
  return `<svg class="trace-diagram" viewBox="${left} ${top} ${width} ${height}"
    role="img" aria-label="从 ${point.id} 到 BIN ${hit.bin} 的光线地面轨迹；终点是轮廓交点">
    <path class="cast" fill-rule="evenodd" d="${hit.ink}"/>
    ${footprintMarkup}
    <path class="traced" fill-rule="evenodd" d="${record.outline}"/>
    <path d="M${px} ${py}L${tx} ${ty}" class="ray-under"/>
    <path d="M${px} ${py}L${tx} ${ty}" class="ray"/>
    <circle cx="${px}" cy="${py}" r="3.6" class="endpoint"/>
    <circle cx="${tx}" cy="${ty}" r="3.6" class="endpoint"/>
    <text x="${px+5}" y="${py-7}">${point.id}</text>
  </svg>
  <p class="diagram-label">平面回查 · 虚线朝太阳（方位 ${plate.az.toFixed(1)}°）；深墨只印所选建筑的模型投影。</p>`;
}

function rawRecord(bin,hit) {
  const record = records[bin];
  const raw = record.raw;
  return `<dl class="field-list">
    <div><dt>建筑编号 · bin</dt><dd>${bin}</dd></div>
    <div><dt>屋顶高度 · height_roof</dt><dd>${record.height===null?`未知 · 原值 ${raw.height_roof ?? "空"}`:`${record.height.toFixed(1)} m <span class="raw-value">原值 ${raw.height_roof} ft</span>`}</dd></div>
    <div><dt>地面高程 · ground_elevation</dt><dd>${raw.ground_elevation===undefined?"原字段缺失":`${raw.ground_elevation} ft · 未入模`}</dd></div>
    ${hit ? `<div><dt>轮廓交点 · 离样点</dt><dd>${hit.distance.toFixed(1)} m</dd></div>` : ""}
  </dl>
  <details class="raw"><summary>原始快照记录 · 含轮廓坐标</summary><pre>${JSON.stringify(raw,null,2)}</pre></details>`;
}

function openEvidence(mode,trigger) {
  const plate = plates[time];
  const point = sites[site];
  const {hits,edge} = plate.readings[site];
  returnTo = trigger;
  method.open = mode === "method";
  $("ev-kicker").textContent = mode==="unknown" ? "缺失标本 / SOURCE" : mode==="method" ? "底稿 / METHOD" : `${point.id} / ${point.name} / ${plate.hour} EDT`;
  if (mode === "unknown") {
    $("ev-title").textContent = `BIN ${specimen}`;
    $("ev-content").innerHTML = `<p class="ev-summary">纸上仍保留这栋建筑的测绘轮廓。屋顶高度原值为 0，代表无有效高度，不按零米投影。</p>${rawRecord(specimen)}`;
  } else if (mode === "method") {
    $("ev-title").textContent = "这张纸怎样印成";
    $("ev-content").innerHTML = "";
  } else if (!hits.length) {
    $("ev-title").textContent = "未命中已建模建筑";
    $("ev-content").innerHTML = `<p class="ev-summary">${coordinates(point)}。朝太阳（方位 ${plate.az.toFixed(1)}°，高度 ${plate.alt.toFixed(1)}°）检查了取样中的有效高度建筑。</p>
      <p>${edge ? "按样本最高屋顶试出的射线已越过取样框，裁片外不能下结论。" : "树木、地形、缺高度的建筑与其他未建模条件，仍可能改变这个位置的现场阴影。"}</p>`;
  } else {
    const objectSelector = hits.length > 1 ? `<div class="evidence-objects" role="group" aria-label="命中的建筑">${hits.map((hit,i)=>`<button type="button" class="building-button" data-hit="${i}">BIN ${hit.bin}</button>`).join("")}</div>` : "";
    $("ev-content").innerHTML = `${objectSelector}<div id="hit-detail"></div>`;
    const paintHit = index => {
      const hit = hits[index];
      $("ev-title").textContent = `BIN ${hit.bin}`;
      jq(".building-button").forEach((button,i) => button.setAttribute("aria-pressed",i===index));
      $("hit-detail").innerHTML = `<p class="ev-summary">到轮廓时，光线离地 ${hit.rayHeight.toFixed(1)} m，低于建模屋顶。${edge ? " 裁片外仍不完备。" : ""}</p>
        ${traceDiagram(plate,point,records[hit.bin],hit)}${rawRecord(hit.bin,hit)}`;
    };
    jq(".building-button").forEach((button,i) => button.addEventListener("click", () => paintHit(i)));
    paintHit(0);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}

$("inspect-point").addEventListener("click", e => openEvidence("point", e.currentTarget));
$("inspect-unknown").addEventListener("click", e => openEvidence("unknown", e.currentTarget));
$("open-method").addEventListener("click", e => openEvidence("method", e.currentTarget));
dialog.addEventListener("close", () => returnTo.focus({preventScroll:true}));

reframe();
typeset();
