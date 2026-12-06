// Score 01. Integer milliseconds are the edition's only stored timing values.
// Classic scripts let both plates run directly from file:// without a server.
const edition = (() => {
  const groups = [['风','停','了，'], ['纸','还','在'], ['动。']];
  const [min, max, step] = [100, 4000, 50];
  const glyphStep = 350, lastHold = 700;
  const seed = [1400,1400];
  const presets = [[2400,400], [400,2400]];
  const seconds = ms => (ms / 1000).toFixed(2);
  const quantize = ms => Math.min(max, Math.max(min, Math.round(ms / step) * step));
  const read = raw => {
    if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(raw.trim())) return null;
    const ms = Math.round(Number(raw) * 1000);
    return ms >= min && ms <= max && ms % step === 0 ? ms : null;
  };
  const encode = gaps => `折白01 | I ${seconds(gaps[0])} s | II ${seconds(gaps[1])} s`;
  const decode = raw => {
    const match = /^折白01\s*\|\s*I\s+([\d.]+)\s*s\s*\|\s*II\s+([\d.]+)\s*s$/.exec(raw.trim());
    if (!match) return null;
    const gaps = [read(match[1]), read(match[2])];
    return gaps.includes(null) ? null : gaps;
  };
  function compile(gaps) {
    let at = 0;
    const hits = [], rests = [], phrases = [];
    for (const [line, group] of groups.entries()) {
      phrases.push({ start: at, text: group.join('') });
      group.forEach((text, column) => {
        hits.push({ at, text, line, column, index: hits.length });
        if (column < group.length - 1) at += glyphStep;
      });
      if (line < gaps.length) {
        rests.push({ start: at, end: at + gaps[line] });
        at += gaps[line];
      }
    }
    return { hits, rests, phrases, duration: at + lastHold };
  }
  return { groups, seed, presets, max, seconds, quantize, read, encode, decode, compile };
})();
