const proof = edition.compile(edition.presets[0]);
const fold = document.querySelectorAll('.fold-line');
const brackets = document.querySelectorAll('.fold-bracket');
const projector = document.getElementById('projected');
const frameLabel = document.getElementById('frame-label');
const time = document.getElementById('proof-time');
const both = document.getElementById('both');
const fmt = edition.seconds;
const contact = document.querySelector('.contact');
const sectionText = proof.phrases.map(({text}) => text);
let raf = 0, start = 0, playing = false;
for (const [i, line] of fold.entries()) {
  line.append(...edition.groups[i].map(text => {
    const glyph = document.createElement('span');
    glyph.textContent = text;
    return glyph;
  }));
  const frame = document.createElement('span');
  frame.textContent = sectionText[i];
  contact.append(frame);
  const rest = proof.rests[i];
  if (rest) {
    const seconds = fmt(rest.end - rest.start);
    brackets[i].style.setProperty('--seconds', seconds);
    brackets[i].textContent = `${i === 0 ? 'I' : 'II'} · ${seconds} s`;
    const cut = document.createElement('span');
    cut.className = 'cut';
    cut.style.setProperty('--seconds', seconds);
    cut.textContent = `暗格 ${seconds} s`;
    contact.append(cut);
  }
}
const glyphs = document.querySelectorAll('.fold-line span');
function frame(at, isStatic) {
  const dark = proof.rests.findIndex(rest => at >= rest.start && at < rest.end);
  proof.hits.forEach((hit, i) => glyphs[i].style.visibility = hit.at <= at ? 'visible' : 'hidden');
  brackets.forEach((bracket, i) => bracket.classList.toggle('active', i === dark));
  const phrase = proof.phrases.findLast(item => at >= item.start);
  projector.textContent = dark === -1 ? phrase.text : '';
  frameLabel.textContent = dark === -1 ? '整段 / 显影' : `暗格 ${dark === 0 ? 'I' : 'II'}`;
  if (isStatic) time.textContent = `定格 / ${fmt(at)} s`;
}
function stop() {
  cancelAnimationFrame(raf);
  both.textContent = '▷ 同时试放';
  playing = false;
}
function animate(now) {
  const at = Math.max(0, Math.min(now - start, proof.duration));
  frame(at, false);
  if (at < proof.duration) raf = requestAnimationFrame(animate);
  else {
    stop();
    time.textContent = `放映完毕 / ${fmt(proof.duration)} s`;
  }
}
both.onclick = () => {
  if (playing) {
    stop();
    time.textContent = '已停止';
    return;
  }
  playing = true;
  start = performance.now();
  both.textContent = '■ 停止试放';
  time.textContent = '正在放映 / 同一组时值';
  animate(start);
};
document.getElementById('freeze').onclick = () => {
  stop();
  frame(1200, true);
};
document.getElementById('fixed').textContent = `静默 · 同一组时值 · ${fmt(proof.duration)} s`;
frame(1200, true);
