const byId = (id) => document.getElementById(id);
const observations = window.darkroomObservations;
const opening = observations.find((record) => record.line === 4);
const records = observations.filter((record) => record.cue === opening.cue)
  .sort((a, b) => a.prediction - b.prediction || a.line - b.line);
const correctCount = records.filter((record) => record.correct).length;
const digits = (line) => String(line).padStart(3, '0');
const outcome = (record) => record.correct ? '答对' : '未答对';
const response = byId('evidence-response');
const frames = byId('frames');
const startCompare = byId('start-compare');
const comparePanel = byId('compare-panel');
const summary = byId('selection-summary');
const announce = byId('announcement');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const version = byId('source-version').textContent;
let selected = opening;
let anchor = null;
let mate = null;

byId('opening-estimate').firstChild.data = opening.prediction;
byId('opening-estimate').closest('.before').style.setProperty('--exposure', `${opening.prediction}%`);
byId('opening-response').textContent = opening.response;
byId('opening-answer').textContent = opening.answer;
byId('opening-lag').textContent = opening.minutes.toFixed(2);
byId('sheet-total').textContent = records.length;
byId('right-count').textContent = correctCount;
byId('wrong-count').textContent = records.length - correctCount;
byId('row-source').href = `https://raw.githubusercontent.com/NYUCCL/omni_releases/${version}/data_release_1/omni_behav_data_release_April-2-2018.csv`;
byId('row-source').target = '_blank';
byId('row-source').rel = 'noreferrer';

for (const record of records) {
  const label = document.createElement('label');
  label.className = 'frame';
  if (record === opening) label.dataset.opening = '';
  label.innerHTML = `<input type="radio" name="frame" id="line-${record.line}">
    <span class="glyph ${record.correct ? 'disk' : 'cross'}" aria-hidden="true"></span>
    <span aria-hidden="true">${record.prediction}%</span><span class="row-id" aria-hidden="true">${digits(record.line)}</span>`;
  const input = label.firstElementChild;
  input.dataset.label = `第 ${record.line} 行，主观估计 ${record.prediction}%，${outcome(record)}${record === opening ? '，开篇记录' : ''}`;
  input.setAttribute('aria-label', input.dataset.label);
  input.addEventListener('change', () => {
    showRecord(record, true);
    if (anchor && record !== anchor) {
      mate = record;
      renderPair();
    }
  });
  frames.append(label);
}

function showRecord(record, announceChoice = false) {
  const changed = selected !== record;
  selected = record;
  byId(`line-${record.line}`).checked = true;
  byId('evidence-number').textContent = digits(record.line);
  byId('entry').textContent = `原 CSV 第 ${record.line} 行`;
  byId('evidence-cue').textContent = record.cue;
  byId('evidence-estimate').textContent = `${record.prediction}%`;
  response.textContent = record.response;
  byId('evidence-answer').textContent = record.answer;
  byId('evidence-score').textContent = `${outcome(record)}（${Number(record.correct)}）`;
  byId('evidence-lag').textContent = `约 ${record.minutes.toFixed(2)} 分钟`;
  const row = document.createElement('b');
  row.textContent = `#${digits(record.line)}`;
  summary.replaceChildren(row, ` · ${record.response} · ${outcome(record)}`);
  byId('to-evidence').setAttribute('aria-label', `查第 ${record.line} 行的原始作答`);
  if (changed && !reducedMotion.matches) {
    response.animate([{opacity: 0.38}, {opacity: 1}], {duration: 180, easing: 'ease-out'});
  }
  if (announceChoice) announce.textContent = `第 ${record.line} 行原始作答：${record.response}。`;
}

function focusFrame(record) {
  byId(`line-${record.line}`).focus();
}

function revealSection(heading, surface) {
  heading.focus({preventScroll: true});
  surface.scrollIntoView({block: matchMedia('(max-width: 760px)').matches ? 'start' : 'nearest'});
}

function renderCard(host, slot, record) {
  host.replaceChildren();
  if (!record) {
    host.textContent = '从印样选第二张。';
    return;
  }
  host.innerHTML = `<p class="pair-line"><span class="slot">${slot}</span> <b></b></p>
    <p class="pair-guess"><strong></strong><span>主观估计</span></p>
    <p class="pair-answer"><strong lang="en"></strong><span>原始作答</span></p>
    <p class="pair-score"><i class="glyph ${record.correct ? 'disk' : 'cross'}" aria-hidden="true"></i> ${outcome(record)}</p>
    <button type="button" class="text-button">看原始记录 <span aria-hidden="true">↘</span></button>`;
  host.querySelector('.pair-line b').textContent = `#${digits(record.line)}`;
  host.querySelector('.pair-guess strong').textContent = `${record.prediction}%`;
  host.querySelector('.pair-answer strong').textContent = record.response;
  const link = host.querySelector('button');
  link.setAttribute('aria-label', `看第 ${record.line} 行原始记录`);
  link.addEventListener('click', () => {
    showRecord(record);
    const heading = byId('entry');
    revealSection(heading, heading.closest('.evidence'));
  });
}

function renderPair() {
  comparePanel.hidden = !anchor;
  const displayed = [[anchor, 'A'], [mate, 'B']];
  for (const input of frames.querySelectorAll('input')) {
    const [record, slot] = displayed.find(([r]) => r && input.id === `line-${r.line}`) ?? [];
    const frame = input.parentElement;
    if (record) frame.dataset.pair = slot;
    else delete frame.dataset.pair;
    input.setAttribute('aria-label', input.dataset.label + (slot ? `，对照 ${slot}` : ''));
  }
  startCompare.firstChild.data = anchor ? '看并列 ' : '并列比较 ';
  startCompare.lastElementChild.textContent = anchor ? '↓' : '＋';
  const nearPair = byId('near-pair');
  nearPair.hidden = !anchor;
  if (!anchor) return;
  nearPair.textContent = mate
    ? `比较中：A #${digits(anchor.line)} ／ B #${digits(mate.line)}`
    : `已固定 A #${digits(anchor.line)}，再选一张。`;
  renderCard(byId('pair-a'), 'A', anchor);
  renderCard(byId('pair-b'), 'B', mate);
  byId('pair-b').classList.toggle('pair-empty', !mate);
  const note = byId('compare-note');
  if (!mate) {
    note.textContent = `第 ${anchor.line} 行已固定为 A。选另一张，看看估计和作答如何变化。`;
  } else {
    const samePrediction = anchor.prediction === mate.prediction;
    const relation = anchor.correct === mate.correct ? `两条记录均${outcome(anchor)}` : '一条答对，一条未答对';
    note.textContent = samePrediction
      ? `同为 ${anchor.prediction}%：${relation}。`
      : `主观估计分别为 ${anchor.prediction}% 和 ${mate.prediction}%；${relation}。`;
  }
}

byId('opening-evidence').addEventListener('click', () => showRecord(opening));
byId('to-sheet').addEventListener('click', () => {
  showRecord(opening);
  const frame = byId(`line-${opening.line}`).parentElement;
  if (!reducedMotion.matches) {
    frame.animate([{boxShadow: 'inset 0 0 0 4px #ff8b66'}, {boxShadow: 'inset 0 0 0 1px #191823'}],
      {duration: 550, easing: 'ease-out'});
  }
});
startCompare.addEventListener('click', () => {
  if (!anchor) {
    anchor = selected;
    mate = records.find(record => record.prediction === anchor.prediction && record.correct !== anchor.correct) || null;
    renderPair();
    if (mate) showRecord(mate);
    else {
      announce.textContent = `第 ${anchor.line} 行已固定为 A。从印样选第二张，再打开并列。`;
      focusFrame(selected);
      return;
    }
  }
  revealSection(byId('compare-title'), comparePanel);
});
byId('compare-back').addEventListener('click', () => focusFrame(selected));
byId('evidence-back').addEventListener('click', () => focusFrame(selected));
byId('close-compare').addEventListener('click', () => {
  anchor = null;
  mate = null;
  renderPair();
  startCompare.focus();
});
showRecord(opening);
