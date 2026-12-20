(() => {
  "use strict";

  // 只在用户实际操作后接通声音。每幕共用一个输出，离场或翻手记就收声。
  const toggle = document.querySelector("#sound");
  let context, output, grain;
  let enabled = true;
  const last = new Map();
  const muted = () => !enabled || document.hidden || document.querySelector("dialog[open]");
  function unlock() {
    if (muted() || !window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      grain = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = grain.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }

  function silence() {
    last.clear();
    if (!output) return;
    const now = context.currentTime;
    output.gain.setTargetAtTime(0, now, .009);
    const old = output;
    setTimeout(() => old.disconnect(), 85);
    output = null;
  }

  toggle.hidden = !window.AudioContext;
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.title = enabled ? "关闭场景声音" : "打开场景声音";
    if (enabled) { unlock(); play("wood", .55); }
    else silence();
  });
  document.addEventListener("pointerdown", unlock, true);
  document.addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) silence(); });

  // 用短促的木质共鸣、低频鼓膜和有频段的气流区分不同动作。
  function play(name, intensity = 1) {
    if (!context || muted() || context.state === "closed" || intensity <= 0) return;
    const now = context.currentTime;
    if (now - (last.get(name) ?? -1) < .042) return;
    last.set(name, now);
    if (!output) {
      output = context.createGain();
      output.gain.value = .65;
      output.connect(context.destination);
    }
    const volume = Math.min(1, intensity);
    function envelope(source, level, span, delay, attack) {
      const gain = context.createGain();
      const time = now + delay;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(level * volume, time + attack);
      gain.gain.exponentialRampToValueAtTime(.0001, time + span);
      source.connect(gain).connect(output);
    }
    function tone(from, to, level, span, delay = 0) {
      const voice = context.createOscillator();
      voice.frequency.setValueAtTime(from, now + delay);
      voice.frequency.exponentialRampToValueAtTime(to, now + delay + span * .66);
      envelope(voice, level, span, delay, .002);
      voice.start(now + delay);
      voice.stop(now + delay + span);
    }
    function brush(hz, level, span, delay = 0, attack = .006) {
      const noise = context.createBufferSource();
      noise.buffer = grain;
      const band = context.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = hz;
      band.Q.value = .85;
      noise.connect(band);
      envelope(band, level, span, delay, attack);
      noise.start(now + delay, Math.random() * .4, span);
    }
    switch (name) {
      case "accent":
      case "drum":
        tone(name === "accent" ? 245 : 188, 82, .42, .31);
        tone(362, 168, .12, .15);
        brush(960, .15, .078);
        break;
      case "wood":
        tone(755, 650, .24, .104);
        tone(1460, 1375, .13, .07);
        brush(2820, .28, .065);
        break;
      case "shutter":
        brush(1560, .27, .065);
        brush(2220, .14, .08, .074);
        break;
      case "shuttle":
        brush(820, .18, .29, 0, .065);
        tone(510, 359, .14, .1, .1);
        break;
      case "water":
      case "pour":
        brush(725, .26, .76, 0, .09);
        brush(1950, .09, .48, .08, .08);
        tone(418, 653, .044, .08, .19);
        break;
      case "drip": tone(696, 1150, .075, .115); break;
      case "rain": brush(1800, .1, 1.42, 0, .2); break;
      case "step":
        brush(360, .22, .26);
        tone(108, 61, .13, .19);
        brush(1240, .06, .15, .06);
        break;
      case "cloth": brush(680, .16, .49, 0, .09); break;
      case "bowl":
        tone(996, 992, .115, .39);
        tone(2036, 2022, .035, .25);
        break;
      case "steam": brush(2460, .121, 1.4, 0, .22); break;
      case "sizzle":
        brush(3410, .155, 1.27, 0, .09);
        for (let i = 0; i < 9; i++) brush(4030, .08, .05, i * .081 + Math.random() * .046);
        break;
      case "slice": brush(1480, .14, .22); tone(330, 244, .11, .083, .085); break;
      case "press": brush(420, .14, .19); tone(172, 105, .08, .095); break;
    }
  }
  window.LingnanAudio = { play, silence };
})();
