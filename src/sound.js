// Plain sine tones. Nothing plays until the person presses a sound button.
let ac = null, bus = null;
export function audio() { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .5; bus.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return { ac, bus }; }
export class Tone {
  constructor(f, vol = .16) { const { ac, bus } = audio(); this.o = ac.createOscillator(); this.g = ac.createGain(); this.o.frequency.value = f; this.g.gain.value = 0; this.o.connect(this.g).connect(bus); this.o.start(); this.g.gain.setTargetAtTime(vol, ac.currentTime, .03); }
  f(v) { this.o.frequency.setTargetAtTime(v, ac.currentTime, .015); }
  stop() { this.g.gain.setTargetAtTime(0, ac.currentTime, .03); this.o.stop(ac.currentTime + .25); }
}
export function play(samples, rate = 22050) {
  const { ac, bus } = audio(), b = ac.createBuffer(1, samples.length, rate); b.copyToChannel(Float32Array.from(samples), 0);
  const s = ac.createBufferSource(); s.buffer = b; s.connect(bus); s.start(); return s;
}
