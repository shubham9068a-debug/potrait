/* ============================================
   LIVING ASCII PORTRAIT ENGINE
   Video frames -> brightness -> ASCII letters
   ============================================ */

const CONFIG = {
  columns: 72,
  cellWidth: 12,
  cellHeight: 12,
  characters: ['♡', '✦', '✿'],
  frameDelay: 83,
  duration: 5 * 60 * 1000,
  introDuration: 6200,
  introStartDelay: 350,
};

const canvas = document.getElementById("portrait");
const screen = canvas.getContext("2d");
const voice = document.getElementById("voice");
const rows = Math.floor((CONFIG.columns * CONFIG.cellWidth * FRAMES.height) / FRAMES.width / CONFIG.cellHeight);
canvas.width = CONFIG.columns * CONFIG.cellWidth;
canvas.height = rows * CONFIG.cellHeight;

const sampler = document.createElement("canvas");
sampler.width = CONFIG.columns;
sampler.height = rows;
const pixels = sampler.getContext("2d", { willReadFrequently: true });
const sheet = new Image();
let endTime = 0;
let introBorn = null;
let introProgress = 0;

function frameIndex(time) {
  const cycle = 2 * FRAMES.count - 2;
  const step = Math.floor(time / CONFIG.frameDelay) % cycle;
  return step < FRAMES.count ? step : cycle - step;
}
function brightness(r, g, b) {
  const luminance = 0.3 * r + 0.59 * g + 0.11 * b;
  return Math.min(1, Math.max(0, (luminance - 30) / 200));
}
function sampleFrame(index) {
  pixels.drawImage(sheet, (index % 8) * FRAMES.width, Math.floor(index / 8) * FRAMES.height,
    FRAMES.width, FRAMES.height, 0, 0, CONFIG.columns, rows);
  return pixels.getImageData(0, 0, CONFIG.columns, rows).data;
}
function randomFor(index, salt) {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}
function easeOutCubic(v) { return 1 - Math.pow(1 - v, 3); }

// Every ASCII particle begins scattered across the screen, then flies into its exact portrait position.
function particlePosition(index, x, y, width, height) {
  const delay = randomFor(index, 4) * 0.22;
  const local = Math.max(0, Math.min(1, (introProgress - delay) / (1 - delay)));
  const eased = easeOutCubic(local);
  const startX = randomFor(index, 1) * width;
  const startY = randomFor(index, 2) * height;
  const driftX = (randomFor(index, 5) - 0.5) * 90 * (1 - eased);
  const driftY = (randomFor(index, 6) - 0.5) * 90 * (1 - eased);
  return {
    x: startX * (1 - eased) + x * eased + driftX,
    y: startY * (1 - eased) + y * eased + driftY,
    alpha: Math.min(1, local * 1.8),
    scale: 0.55 + 0.45 * eased
  };
}
function paint(data) {
  screen.clearRect(0, 0, canvas.width, canvas.height);
  screen.textAlign = "center";
  screen.textBaseline = "middle";
  for (let i = 0; i < data.length; i += 4) {
    const value = brightness(data[i], data[i + 1], data[i + 2]);
    const cell = i / 4;
    const targetX = (cell % CONFIG.columns) * CONFIG.cellWidth + CONFIG.cellWidth / 2;
    const targetY = Math.floor(cell / CONFIG.columns) * CONFIG.cellHeight + CONFIG.cellHeight / 2;
    const letter = Math.round(value * (CONFIG.characters.length - 1));
    const shade = Math.floor(55 + value * 200);
    const pos = particlePosition(cell, targetX, targetY, canvas.width, canvas.height);
    if (pos.alpha <= 0) continue;
    screen.save();
    screen.globalAlpha = pos.alpha;
    screen.translate(pos.x, pos.y);
    screen.scale(pos.scale, pos.scale);
    screen.font = "bold 12px sans-serif";
    screen.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
    screen.fillText(CONFIG.characters[letter], 0, 0);
    screen.restore();
  }
}
function updateIntro(time) {
  if (introBorn === null) introBorn = time;
  const elapsed = time - introBorn - CONFIG.introStartDelay;
  introProgress = Math.max(0, Math.min(1, elapsed / CONFIG.introDuration));
}
function animate(time) {
  if (endTime && time > endTime) {
    voice.pause();
    endTime = 0;
    return;
  }
  updateIntro(time);
  const portraitTime = Math.max(0, time - introBorn - CONFIG.introStartDelay - CONFIG.introDuration);
  paint(sampleFrame(frameIndex(portraitTime)));
  requestAnimationFrame(animate);
}
function start() {
  if (endTime) return;
  endTime = performance.now() + CONFIG.duration;
  voice.currentTime = 0;
  voice.play().catch(() => {});
  if (introProgress >= 1) introBorn = performance.now() - CONFIG.introStartDelay - CONFIG.introDuration;
}
sheet.onload = () => requestAnimationFrame(animate);
sheet.src = FRAMES.image;
addEventListener("click", start);
addEventListener("click", () => { document.documentElement.requestFullscreen?.().catch(() => {}); });
