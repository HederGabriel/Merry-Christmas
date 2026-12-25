const scenes = [...document.querySelectorAll(".scene")];
const startButton = document.getElementById("start-button");
const messageButton = document.getElementById("message-button");
const replayButton = document.getElementById("replay-button");
const devTreeButton = document.getElementById("dev-tree-button");
const devReplayButton = document.getElementById("dev-replay-button");
const soundButton = document.getElementById("sound-button");
const soundLabel = document.getElementById("sound-label");

function showScene(id) {
  scenes.forEach(scene => scene.classList.toggle("active", scene.id === id));
}

startButton.addEventListener("click", async () => {
  showScene("christmas");
  startMusic();
});

messageButton.addEventListener("click", () => showScene("message"));
replayButton.addEventListener("click", () => showScene("intro"));
devTreeButton.addEventListener("click", () => {
  showScene("dev-tree");
  startDevTreeAnimation();
});
devReplayButton.addEventListener("click", () => showScene("intro"));

// Trilha instrumental original sintetizada no navegador: não depende de arquivo ou serviço externo.
let audioContext;
let masterGain;
let musicTimer;
let musicEnabled = true;
let noteIndex = 0;

const melody = [
  [523.25, 659.25, 783.99], [659.25, 783.99, 987.77],
  [587.33, 698.46, 880.00], [523.25, 659.25, 783.99],
  [493.88, 587.33, 739.99], [523.25, 659.25, 783.99],
  [440.00, 554.37, 659.25], [493.88, 587.33, 739.99]
];

function playTone(frequency, start, duration, volume, type = "sine") {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playChord() {
  if (!audioContext || !musicEnabled) return;
  const now = audioContext.currentTime;
  const chord = melody[noteIndex % melody.length];
  chord.forEach((frequency, index) => {
    playTone(frequency / 2, now + index * 0.035, 2.8, 0.035);
  });
  playTone(chord[0] * 2, now + 0.15, 1.5, 0.018, "triangle");
  // Pequeno sino suave no final de cada compasso.
  if (noteIndex % 2 === 0) playTone(chord[2] * 2, now + 0.55, 1.2, 0.012, "sine");
  noteIndex++;
}

async function startMusic() {
  if (!musicEnabled) return;
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.55;
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === "suspended") await audioContext.resume();
    if (!musicTimer) {
      playChord();
      musicTimer = window.setInterval(playChord, 1900);
    }
  } catch (error) {
    soundLabel.textContent = "Som indisponível";
  }
}

soundButton.addEventListener("click", async () => {
  musicEnabled = !musicEnabled;
  soundLabel.textContent = musicEnabled ? "Som ligado" : "Som desligado";
  soundButton.setAttribute("aria-label", musicEnabled ? "Desativar música" : "Ativar música");
  if (musicEnabled) {
    await startMusic();
    if (masterGain && audioContext) masterGain.gain.setTargetAtTime(0.55, audioContext.currentTime, 0.2);
  } else if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.15);
  }
});

// Neve em canvas, com quantidade adaptada ao tamanho da tela.
const canvas = document.getElementById("snow");
const ctx = canvas.getContext("2d");
let flakes = [];
let width = 0;
let height = 0;

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(150, Math.floor(width / 8));
  flakes = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() * 2.2 + 0.5,
    speed: Math.random() * 0.8 + 0.25,
    drift: (Math.random() - 0.5) * 0.45,
    opacity: Math.random() * 0.55 + 0.2
  }));
}

function drawSnow() {
  ctx.clearRect(0, 0, width, height);
  for (const flake of flakes) {
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 248, 226, ${flake.opacity})`;
    ctx.fill();
    flake.y += flake.speed;
    flake.x += flake.drift;
    if (flake.y > height + 5) { flake.y = -5; flake.x = Math.random() * width; }
    if (flake.x > width + 5) flake.x = -5;
    if (flake.x < -5) flake.x = width + 5;
  }
  requestAnimationFrame(drawSnow);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
drawSnow();


// Árvore ASCII/DEV: símbolos de código formam a copa e giram em perspectiva.
const devCanvas = document.getElementById("dev-tree-canvas");
const devCtx = devCanvas.getContext("2d");
let devWidth = 0;
let devHeight = 0;
let devFrame = 0;
let devAnimationStarted = false;
let devPoints = [];
const codeGlyphs = ["<>", "{}", "[]", "()", ";", "/", "*", "0", "1", "=", "+", "#", "$", "&&", "=>", "const", "let", "fn"];
const greenTones = ["#76d69a", "#4cae78", "#a4e6ad", "#d5c17b", "#e8d99d"];

function createDevTreePoints() {
  devPoints = [];
  const rows = 22;
  for (let row = 0; row < rows; row++) {
    const y = row / (rows - 1);
    const count = 7 + Math.round(y * 17);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (row % 2) * 0.12;
      const radius = (0.08 + y * 0.88) * (0.86 + Math.random() * 0.18);
      devPoints.push({
        x: Math.cos(angle) * radius,
        y: y,
        z: Math.sin(angle) * radius,
        glyph: codeGlyphs[Math.floor(Math.random() * codeGlyphs.length)],
        tone: greenTones[Math.floor(Math.random() * greenTones.length)],
        size: 9 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2
      });
    }
  }
  // Tronco em pequenos blocos de código.
  for (let i = 0; i < 12; i++) {
    devPoints.push({ x: (Math.random() - .5) * .18, y: 1.02 + Math.random() * .13,
      z: (Math.random() - .5) * .12, glyph: ["{", "}", "|", "#"][i % 4],
      tone: "#b68b55", size: 12, phase: Math.random() * 6 });
  }
}

function resizeDevTree() {
  if (!devCanvas) return;
  const rect = devCanvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  devWidth = Math.max(1, rect.width);
  devHeight = Math.max(1, rect.height);
  devCanvas.width = Math.round(devWidth * ratio);
  devCanvas.height = Math.round(devHeight * ratio);
  devCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  createDevTreePoints();
}

function drawDevTree() {
  if (!devCanvas || !devWidth || !devHeight) return;
  devFrame += 0.012;
  devCtx.clearRect(0, 0, devWidth, devHeight);
  const centerX = devWidth / 2;
  const centerY = devHeight * .53;
  const scale = Math.min(devWidth * .36, devHeight * .43);

  // Halo discreto atrás da árvore.
  const halo = devCtx.createRadialGradient(centerX, centerY, 5, centerX, centerY, scale * 1.5);
  halo.addColorStop(0, "rgba(68, 173, 111, .16)");
  halo.addColorStop(1, "rgba(68, 173, 111, 0)");
  devCtx.fillStyle = halo;
  devCtx.fillRect(0, 0, devWidth, devHeight);

  const projected = devPoints.map(point => {
    const angle = devFrame + point.y * .5;
    const rx = point.x * Math.cos(angle) - point.z * Math.sin(angle);
    const rz = point.x * Math.sin(angle) + point.z * Math.cos(angle);
    const perspective = 1 / (1.35 + rz * .22);
    return { ...point, sx: centerX + rx * scale * perspective,
      sy: centerY - (point.y - .48) * scale * 1.55 * perspective,
      depth: rz, perspective };
  }).sort((a, b) => a.depth - b.depth);

  // Linha de luz em espiral, envolvendo a copa.
  devCtx.save();
  devCtx.strokeStyle = "rgba(231, 197, 112, .45)";
  devCtx.lineWidth = 1.2;
  devCtx.shadowColor = "#e6c77a";
  devCtx.shadowBlur = 8;
  devCtx.beginPath();
  for (let t = 0; t < 1; t += .005) {
    const angle = t * Math.PI * 8 + devFrame * .45;
    const radius = (.1 + t * .85) * scale;
    const x = centerX + Math.cos(angle) * radius * .55;
    const y = centerY - (t - .48) * scale * 1.55;
    if (t === 0) devCtx.moveTo(x, y); else devCtx.lineTo(x, y);
  }
  devCtx.stroke();
  devCtx.restore();

  for (const point of projected) {
    const alpha = .48 + (point.depth + 1) * .2;
    devCtx.globalAlpha = Math.max(.35, Math.min(1, alpha));
    devCtx.fillStyle = point.tone;
    devCtx.font = `${Math.max(7, point.size * point.perspective)}px "JetBrains Mono", monospace`;
    devCtx.textAlign = "center";
    devCtx.shadowColor = point.tone;
    devCtx.shadowBlur = point.depth > .15 ? 10 : 3;
    devCtx.fillText(point.glyph, point.sx, point.sy);
  }
  devCtx.globalAlpha = 1;
  devCtx.shadowBlur = 0;

  // Estrela no topo e pequenos pontos luminosos.
  const starY = centerY - scale * .82;
  const pulse = 1 + Math.sin(devFrame * 3) * .13;
  devCtx.save();
  devCtx.translate(centerX, starY);
  devCtx.scale(pulse, pulse);
  devCtx.fillStyle = "#ffe8a5";
  devCtx.shadowColor = "#ffe8a5";
  devCtx.shadowBlur = 22;
  devCtx.font = "30px Georgia";
  devCtx.textAlign = "center";
  devCtx.fillText("✦", 0, 8);
  devCtx.restore();

  // Pequenos caracteres orbitando como partículas digitais.
  for (let i = 0; i < 13; i++) {
    const a = devFrame * .7 + i * Math.PI * 2 / 13;
    const orbit = scale * (1.05 + .08 * Math.sin(devFrame + i));
    devCtx.fillStyle = i % 3 === 0 ? "#e6c77a" : "#75c995";
    devCtx.globalAlpha = .55 + .35 * Math.sin(devFrame * 2 + i);
    devCtx.font = "11px monospace";
    devCtx.fillText(["</>", "{}", "*", "01"][i % 4], centerX + Math.cos(a) * orbit,
      centerY + Math.sin(a) * orbit * .55);
  }
  devCtx.globalAlpha = 1;
  requestAnimationFrame(drawDevTree);
}

function startDevTreeAnimation() {
  if (devAnimationStarted) return;
  devAnimationStarted = true;
  // Aguarda a transição da cena para medir o canvas corretamente.
  window.setTimeout(() => {
    resizeDevTree();
    drawDevTree();
  }, 350);
}

window.addEventListener("resize", resizeDevTree);
