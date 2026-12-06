window.AudioEngine = (function () {
  let ctx = null, muted = false, masterGain = null, bgmTimer = null, currentTrack = null, stepIndex = 0;
  const NOTE = { _: 0, C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94, C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88, C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, Bb5: 932.33, B5: 987.77, C6: 1046.50 };
  const OVERWORLD_MELODY = ["E5","G5","A5","G5","E5","D5","C5","_","D5","E5","G5","E5","D5","_","_","_","E5","G5","A5","C6","B5","A5","G5","E5","D5","E5","D5","B4","C5","_","_","_"];
  const OVERWORLD_BASS = ["C3","G3","C3","G3","A3","E3","A3","E3","F3","C3","F3","C3","G3","D3","G3","D3","C3","G3","A3","E3","F3","C3","G3","D3","G3","D3","G3","G3","C3","G3","C3","_"];
  const BATTLE_MELODY = ["E5","E5","D5","E5","G5","_","Fs5","E5","D5","D5","C5","D5","F5","_","E5","D5","E5","G5","A5","G5","B5","A5","G5","Fs5","E5","D5","E5","G5","A5","_","B5","_"];
  const BATTLE_BASS = ["E3","B3","E3","B3","E3","B3","D3","A3","D3","A3","D3","A3","D3","A3","C3","G3","C3","G3","A3","E3","B3","Fs3","E3","B3","C3","D3","E3","E3","A3","E3","B3","Fs3"];
  const BOSS_MELODY = ["A4","C5","E5","A5","G5","E5","Eb5","D5","C5","Eb5","G5","Bb5","A5","_","E5","_","A5","G5","Fs5","E5","F5","E5","D5","C5","B4","D5","E5","Ab4","A4","C5","E5","_"];
  const BOSS_BASS = ["A3","A3","E3","E3","A3","G3","Fs3","F3","C3","C3","G3","G3","A3","E3","A3","E3","F3","F3","C3","C3","D3","D3","A3","A3","E3","E3","B3","E3","A3","E3","A3","A3"];
  function ensureContext() {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); masterGain = ctx.createGain(); masterGain.gain.value = muted ? 0 : 0.22; masterGain.connect(ctx.destination); }
    if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx;
  }
  function playTone(freq, duration, type = "square", volume = 0.25, delay = 0, slideTo = null) {
    if (muted || !freq) return; const ac = ensureContext(); if (!ac) return;
    const now = ac.currentTime + delay, osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(0.0001, now); gain.gain.linearRampToValueAtTime(volume, now + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain); gain.connect(masterGain); osc.start(now); osc.stop(now + duration + 0.02);
  }
  function playNoise(duration, volume = 0.16, delay = 0) {
    if (muted) return; const ac = ensureContext(); if (!ac) return;
    const now = ac.currentTime + delay, bs = Math.max(1, Math.floor(ac.sampleRate * duration)), buf = ac.createBuffer(1, bs, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < bs; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.setValueAtTime(900, now);
    const g = ac.createGain(); g.gain.setValueAtTime(volume, now); g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(f); f.connect(g); g.connect(masterGain); src.start(now); src.stop(now + duration + 0.02);
  }
  const sfx = {
    step() { playNoise(0.035, 0.055); }, blip() { playTone(680, 0.045, "square", 0.16); },
    confirm() { playTone(587, 0.055, "square", 0.18, 0); playTone(880, 0.08, "square", 0.18, 0.05); },
    cancel() { playTone(440, 0.055, "square", 0.16, 0); playTone(293, 0.08, "square", 0.16, 0.05); },
    bump() { playTone(135, 0.06, "triangle", 0.22, 0, 90); },
    door() { playTone(320, 0.07, "square", 0.15, 0, 520); playNoise(0.08, 0.08, 0.03); },
    moto() { playTone(110, 0.12, "sawtooth", 0.2, 0, 240); playTone(165, 0.14, "sawtooth", 0.22, 0.11, 340); playNoise(0.18, 0.09, 0.04); },
    encounter() { [330,415,494,659,494,659,880].forEach((f, i) => playTone(f, 0.065, "square", 0.22, i * 0.055)); },
    hit() { playNoise(0.11, 0.26, 0); playTone(220, 0.11, "sawtooth", 0.22, 0, 75); },
    superHit() { playNoise(0.14, 0.28, 0); playTone(523, 0.07, "square", 0.22, 0); playTone(784, 0.12, "square", 0.24, 0.06, 220); },
    status() { playTone(420, 0.08, "triangle", 0.2, 0, 620); playTone(620, 0.08, "triangle", 0.2, 0.08, 360); playTone(360, 0.1, "triangle", 0.2, 0.16, 540); },
    heal() { const n = [523.25,523.25,523.25,659.25,783.99], t = [0,0.14,0.28,0.42,0.56]; n.forEach((f, i) => playTone(f, i === 4 ? 0.28 : 0.12, "square", 0.2, t[i])); },
    levelUp() { [523.25,659.25,783.99,1046.5].forEach((f, i) => playTone(f, i === 3 ? 0.28 : 0.09, "square", 0.22, i * 0.09)); },
    recruit() { const n = [392,523.25,659.25,783.99,659.25,1046.5], d = [0.09,0.09,0.09,0.14,0.09,0.34]; let t = 0; n.forEach((f, i) => { playTone(f, d[i], "square", 0.22, t); t += d[i] * 0.95; }); },
    victory() { const n = [523.25,587.33,659.25,783.99,659.25,783.99,1046.5], t = [0,0.1,0.2,0.32,0.48,0.58,0.72]; n.forEach((f, i) => playTone(f, i === 6 ? 0.42 : 0.11, "square", 0.24, t[i])); },
    faint() { playTone(392, 0.12, "square", 0.2, 0, 293); playTone(293, 0.14, "square", 0.2, 0.12, 196); playTone(196, 0.25, "triangle", 0.22, 0.26, 110); }
  };
  function stopMusic() { if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; } currentTrack = null; }
  function startMusic(track) {
    if (currentTrack === track && bgmTimer) return; stopMusic(); currentTrack = track; stepIndex = 0;
    let melody, bass, stepMs;
    if (track === "overworld") { melody = OVERWORLD_MELODY; bass = OVERWORLD_BASS; stepMs = 215; }
    else if (track === "battle") { melody = BATTLE_MELODY; bass = BATTLE_BASS; stepMs = 148; }
    else if (track === "boss") { melody = BOSS_MELODY; bass = BOSS_BASS; stepMs = 132; }
    else return;
    bgmTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const m = NOTE[melody[stepIndex % melody.length]] || 0, b = NOTE[bass[stepIndex % bass.length]] || 0;
      if (m) playTone(m, (stepMs / 1000) * 0.78, "square", 0.085);
      if (b) playTone(b, (stepMs / 1000) * 0.85, "triangle", 0.11);
      stepIndex = (stepIndex + 1) % melody.length;
    }, stepMs);
  }
  function unlock() { ensureContext(); }
  function setMuted(isMuted) { muted = !!isMuted; if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, ctx.currentTime, 0.02); return muted; }
  function toggleMute() { return setMuted(!muted); }
  function isMuted() { return muted; }
  return { sfx, startMusic, stopMusic, unlock, setMuted, toggleMute, isMuted };
})();
