const $ = id => document.getElementById(id);
const folio = document.querySelector('.folio');
const gaps = [$('gap-0'), $('gap-1')], restInputs = [$('rest-0'), $('rest-1')];
const positions = ['「风停了，」之后', '「动。」之前'];
let current = edition.seed, previous = null, score = edition.compile(current);
document.querySelectorAll('.score-text').forEach((span, i) => {
  span.textContent = score.phrases[i].text;
});
const glyphs = [];
for (const hit of score.hits) {
  const glyph = document.createElement('span');
  glyph.className = 'glyph';
  glyph.textContent = hit.text;
  document.querySelector(`[data-line="${hit.line}"]`).append(glyph);
  glyphs.push(glyph);
}
const fmt = edition.seconds;
let scene = null, hold = null, raf = 0, visible = glyphs.length;
let audio = null, soundOn = false;
const stillNote = '从上往下读，空白也占一拍。';
$('pair-duration').textContent = fmt(score.duration);

function showGlyphs(count) {
  if (count === visible) return;
  glyphs.forEach((glyph, i) => {
    glyph.classList.toggle('is-away', i >= count);
    glyph.classList.toggle('is-new', i >= visible && i < count);
  });
  visible = count;
}
function drawRest(i, ms, state) {
  const gap = gaps[i];
  gap.style.setProperty('--seconds', ms / 1000);
  gap.classList.toggle('waiting', Boolean(state));
  gap.classList.toggle('holding', state === 'hold');
  gap.querySelector('.gap-time').textContent = fmt(ms) + ' s';
  if (state !== 'hold') {
    gap.style.setProperty('--stored-seconds', ms / 1000);
    gap.setAttribute('aria-label', `${positions[i]}的空白，${fmt(ms)} 秒`);
  }
}
function busy(active) {
  folio.classList.toggle('busy', active);
  $('stop').disabled = !active;
  const plateStop = $('plate-stop');
  if (!active && document.activeElement === plateStop) gaps[0].focus({ preventScroll: true });
  if (!active && document.activeElement === $('stop')) {
    $('replay').focus({ preventScroll: true });
  }
  plateStop.hidden = !active;
}
function silence() {
  if (!scene?.bus) return;
  scene.bus.disconnect();
  for (const tone of scene.tones) tone.stop(audio.currentTime);
}
function resetStage(note = stillNote) {
  cancelAnimationFrame(raf);
  silence();
  scene = hold = null;
  busy(false);
  showGlyphs(glyphs.length);
  current.forEach((ms, i) => drawRest(i, ms));
  $('plate-note').textContent = note;
}
function renderScore() {
  score = edition.compile(current);
  $('total').textContent = `全句 ${fmt(score.duration)} s`;
  current.forEach((ms, i) => {
    restInputs[i].value = fmt(ms);
    restInputs[i].removeAttribute('aria-invalid');
    drawRest(i, ms);
  });
  $('code').value = edition.encode(current);
  $('undo').disabled = previous === null;
  $('exchange-status').textContent = '';
}
function commit(next) {
  if (next.some((value, i) => value !== current[i])) {
    previous = current;
    current = next;
  }
  renderScore();
}
function ticks(now) {
  if (hold) {
    const ms = edition.quantize(now - hold.began);
    if (ms !== hold.last) {
      drawRest(hold.i, ms, 'hold');
      $('plate-note').textContent = ms === edition.max ? '已到 4.00 s 上限 · 松手落字' : '松手落字 · Esc 取消';
      hold.last = ms;
    }
    raf = requestAnimationFrame(ticks);
    return;
  }
  if (!scene) return;
  const t = scene.bus ? (audio.currentTime - scene.zero) * 1000 + scene.from : now - scene.zero + scene.from;
  if (t >= score.duration) {
    const done = scene.done;
    resetStage('落版 · 可在下方改谱或复演');
    $('status').textContent = done;
    return;
  }
  showGlyphs(score.hits.filter(hit => hit.at <= t + 0.15).length);
  const rest = score.rests.findIndex(({ start, end }) => t >= start && t < end);
  if (rest !== scene.rest) {
    current.forEach((ms, i) => drawRest(i, ms, i === rest ? 'play' : ''));
    $('plate-note').textContent = rest === -1 ? '依谱落字' : `留白 ${rest === 0 ? 'I' : 'II'} · ${fmt(current[rest])} s`;
    scene.rest = rest;
  }
  raf = requestAnimationFrame(ticks);
}
function play(from = 0, done = '复演结束。') {
  resetStage();
  scene = { from, done, rest: -2, bus: null, tones: new Set(), zero: performance.now() };
  $('status').textContent = '';
  if (soundOn && audio.state === 'running') {
    scene.bus = audio.createGain();
    scene.bus.connect(audio.destination);
    scene.zero = audio.currentTime + .028;
    // One paper-like impulse for each arrival; the pauses have no audio events.
    for (const hit of score.hits.filter(hit => hit.at >= from)) {
      const t = scene.zero + (hit.at - from) / 1000;
      const tone = audio.createOscillator(), envelope = audio.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime([226,214,193,253,238,224,171][hit.index], t);
      tone.frequency.exponentialRampToValueAtTime(144, t + .09);
      envelope.gain.setValueAtTime(.0002, t);
      envelope.gain.exponentialRampToValueAtTime(.11, t + .008);
      envelope.gain.exponentialRampToValueAtTime(.0002, t + .155);
      tone.connect(envelope).connect(scene.bus);
      const tones = scene.tones;
      tones.add(tone);
      tone.onended = () => {
        tones.delete(tone);
        tone.disconnect();
        envelope.disconnect();
      };
      tone.start(t);
      tone.stop(t + .165);
    }
  }
  busy(true);
  ticks(performance.now());
}
function stop() {
  if (!scene && !hold) return;
  const cancelled = Boolean(hold);
  resetStage(cancelled ? '这次按住已取消。' : '已停止 · 回到全句');
  $('status').textContent = cancelled ? '未改变谱上的时值。' : '复演已停止。';
}
function press(i, pointer) {
  if (hold) return;
  resetStage();
  hold = { i, pointer, began: performance.now(), last: -1 };
  $('status').textContent = '';
  showGlyphs(score.hits.filter(hit => hit.line <= i).length);
  busy(true);
  ticks(hold.began);
}
function release(i, pointer) {
  if (hold?.i !== i || hold.pointer !== pointer) return;
  const elapsed = performance.now() - hold.began;
  const changed = edition.quantize(elapsed);
  cancelAnimationFrame(raf);
  hold = null;
  if (pointer !== null && elapsed < 160) {
    resetStage();
    restInputs[i].focus();
    restInputs[i].select();
    return;
  }
  commit(current.map((value, j) => j === i ? changed : value));
  play(score.rests[i].end, `已写入空白 ${i === 0 ? 'I' : 'II'}：${fmt(changed)} s。可继续改谱。`);
}
gaps.forEach((gap, i) => {
  gap.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || hold) return;
    event.preventDefault();
    // Commit any focused rest field before beginning a take.
    gap.focus({ preventScroll: true });
    gap.setPointerCapture(event.pointerId);
    press(i, event.pointerId);
  });
  gap.addEventListener('pointerup', event => release(i, event.pointerId));
  gap.addEventListener('lostpointercapture', event => {
    if (hold?.pointer === event.pointerId) stop();
  });
  gap.addEventListener('click', event => {
    if (event.detail !== 0) return;
    restInputs[i].focus();
    restInputs[i].select();
  });
  gap.addEventListener('keydown', event => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    if (!event.repeat) press(i, null);
  });
  gap.addEventListener('keyup', event => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    release(i, null);
  });
  gap.addEventListener('blur', () => {
    if (hold?.i === i && hold.pointer === null) stop();
  });
});
restInputs.forEach((input, i) => {
  const save = () => {
    if (input.value === fmt(current[i])) {
      if (input.hasAttribute('aria-invalid')) {
        input.removeAttribute('aria-invalid');
        $('status').textContent = '保留原时值。';
      }
      return true;
    }
    const ms = edition.read(input.value);
    if (ms === null) {
      input.setAttribute('aria-invalid', 'true');
      $('status').textContent = '此时值未写入。请填 0.10–4.00 秒的 0.05 秒倍数。';
      return false;
    }
    resetStage();
    commit(current.map((value, j) => j === i ? ms : value));
    $('status').textContent = `已改为空白 ${i === 0 ? 'I' : 'II'}：${fmt(ms)} s。`;
    return true;
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (save()) input.blur();
  });
});
['reading-first', 'reading-second'].forEach((id, i) => {
  $(id).onclick = () => {
    resetStage();
    commit(edition.presets[i]);
    play();
  };
});
$('replay').onclick = () => {
  const invalid = restInputs.find(input => input.getAttribute('aria-invalid') === 'true');
  if (invalid) {
    invalid.focus();
    return;
  }
  play();
  $('stop').focus({ preventScroll: true });
};
$('stop').onclick = $('plate-stop').onclick = stop;
$('undo').onclick = () => {
  resetStage();
  current = previous;
  previous = null;
  renderScore();
  $('status').textContent = '已回到上一份谱。';
  $('replay').focus({ preventScroll: true });
};
$('select').onclick = () => {
  $('code').focus();
  $('code').select();
  $('exchange-status').textContent = '已选中；用设备的复制命令带走。';
};
$('receive').onclick = () => {
  const next = edition.decode($('code').value);
  if (!next) {
    $('exchange-status').textContent = '这行谱无法读入；请粘贴完整的「折白01」短谱。';
    return;
  }
  resetStage();
  commit(next);
  $('exchange-status').textContent = '已读入这份谱。点击「复演此谱」即可重现相同节奏。';
};
$('sound').onclick = async () => {
  stop();
  const button = $('sound');
  if (soundOn) soundOn = false;
  else {
    button.disabled = true;
    try {
      audio ??= new AudioContext();
      await audio.resume();
      soundOn = audio.state === 'running';
    } catch {
      $('plate-note').textContent = '声音不可用 · 仍可无声演奏';
    } finally {
      button.disabled = false;
    }
  }
  button.setAttribute('aria-pressed', String(soundOn));
  $('sound-state').textContent = soundOn ? '开' : '关';
  if (soundOn) $('plate-note').textContent = '声音已开启 · 下一次落字发声';
};
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') stop();
});
window.addEventListener('blur', () => { if (hold) stop(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
renderScore();
