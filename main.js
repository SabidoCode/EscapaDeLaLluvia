// Estado del juego
const state = {
  running: false,
  time: 0,
  best: Number(localStorage.getItem('bestTime') || 0),
  coins: 0,
  keys: {},
  player: { x: 50, y: 50, size: 64, speed: 3, el: null },
  enemies: [],
  coinsArr: [],
  config: { enemyCount: 1, enemySpeed: 1.5 }
};

// Utils
const $ = sel => document.querySelector(sel);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const rand = (min, max) => Math.random() * (max - min) + min;

// DOM
const game = $('#game');
const hudTime = $('#time');
const hudBest = $('#best');
const hudCoins = $('#coins');
const hudStatus = $('#status');
const audio = $('#bgm');
const playerSpeed = $('#playerSpeed');
const enemySpeed = $('#enemySpeed');
const enemyCount = $('#enemyCount');
const bgSelect = $('#bgSelect');
const musicVol = $('#musicVol');
const lblPSpeed = $('#lblPSpeed');
const lblESpeed = $('#lblESpeed');
const lblEnemies = $('#lblEnemies');
const lblVol = $('#lblVol');

hudBest.textContent = state.best.toFixed(1);

// Entrada
window.addEventListener('keydown', e => { state.keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup',   e => { state.keys[e.key.toLowerCase()] = false; });

// Panel
playerSpeed.addEventListener('input', () => {
  state.player.speed = Number(playerSpeed.value);
  lblPSpeed.textContent = playerSpeed.value;
});
enemySpeed.addEventListener('input', () => {
  state.config.enemySpeed = Number(enemySpeed.value);
  lblESpeed.textContent = enemySpeed.value;
  state.enemies.forEach(en => en.speed = state.config.enemySpeed);
});
enemyCount.addEventListener('input', () => {
  state.config.enemyCount = Number(enemyCount.value);
  lblEnemies.textContent = enemyCount.value;
  if (state.running) spawnEnemies();
});
bgSelect.addEventListener('change', () => {
  game.classList.remove('bg-grid','bg-space','bg-grass');
  game.classList.add({grid:'bg-grid', space:'bg-space', grass:'bg-grass'}[bgSelect.value]);
});
musicVol.addEventListener('input', () => {
  audio.volume = Number(musicVol.value);
  lblVol.textContent = Math.round(audio.volume*100) + '%';
});

function startMusic(){
  audio.volume = Number(musicVol.value);
  audio.currentTime = 0;
  audio.play().catch(err => console.warn('Audio bloqueado hasta interacción:', err));
}

// Crear elementos
function createDiv(cls){ const el = document.createElement('div'); el.className = cls; return el; }
function spawnPlayer(){
  if (!state.player.el){
    state.player.el = createDiv('entity');
    state.player.el.id = 'player';
    game.appendChild(state.player.el);
  }
  state.player.x = (game.clientWidth - state.player.size)/2;
  state.player.y = (game.clientHeight - state.player.size)/2;
  drawEntity(state.player);
}
function spawnEnemies(){
  state.enemies.forEach(e => e.el.remove());
  state.enemies = [];
  for (let i = 0; i < state.config.enemyCount; i++){
    const e = { x: rand(0, game.clientWidth-64), y: rand(0, game.clientHeight-64), size: 64, speed: state.config.enemySpeed, el: createDiv('entity enemy') };
    game.appendChild(e.el);
    state.enemies.push(e);
    drawEntity(e);
  }
}
function spawnCoin(){
  const c = { x: rand(10, game.clientWidth-28), y: rand(10, game.clientHeight-28), el: createDiv('coin') };
  game.appendChild(c.el);
  c.el.style.transform = `translate(${c.x}px, ${c.y}px)`;
  state.coinsArr.push(c);
}
function clearCoins(){ state.coinsArr.forEach(c=>c.el.remove()); state.coinsArr=[]; }
function drawEntity(ent){ ent.el.style.transform = `translate(${ent.x}px, ${ent.y}px)`; }

function reset(){
  state.time = 0;
  state.coins = 0;
  hudCoins.textContent = '0';
  hudTime.textContent  = '0.0';
  state.running = false;
  hudStatus.textContent = 'Listo';
  clearCoins(); spawnPlayer(); spawnEnemies(); spawnCoin();
}

// Loop
let last = 0;
function loop(ts){
  if (!last) last = ts; const dt = (ts - last) / 16.67; last = ts;
  if (state.running){ update(dt); hudTime.textContent = state.time.toFixed(1); }
  requestAnimationFrame(loop);
}

function update(dt){
  const p = state.player;
  const s = p.speed * dt;
  if (state.keys['arrowleft']||state.keys['a']) p.x -= s;
  if (state.keys['arrowright']||state.keys['d']) p.x += s;
  if (state.keys['arrowup']||state.keys['w']) p.y -= s;
  if (state.keys['arrowdown']||state.keys['s']) p.y += s;
  p.x = clamp(p.x, 0, game.clientWidth - p.size);
  p.y = clamp(p.y, 0, game.clientHeight - p.size);
  drawEntity(p);

  for (const e of state.enemies){
    const dx=p.x-e.x, dy=p.y-e.y, len=Math.hypot(dx,dy)||1;
    e.x += (dx/len)*e.speed*dt;
    e.y += (dy/len)*e.speed*dt;
    e.x = clamp(e.x, 0, game.clientWidth - e.size);
    e.y = clamp(e.y, 0, game.clientHeight - e.size);
    drawEntity(e);
    if (Math.abs(p.x - e.x) < 48 && Math.abs(p.y - e.y) < 48){ gameOver(); return; }
  }

  for (let i = state.coinsArr.length - 1; i >= 0; i--){
    const c = state.coinsArr[i];
    if (Math.abs(p.x - c.x) < 32 && Math.abs(p.y - c.y) < 32){
      c.el.remove(); state.coinsArr.splice(i,1);
      state.coins++; hudCoins.textContent = String(state.coins);
      if (state.coins % 3 === 0 && state.enemies.length < 8){
        const e = { x: rand(0, game.clientWidth-64), y: rand(0, game.clientHeight-64), size: 64, speed: state.config.enemySpeed, el: createDiv('entity enemy') };
        game.appendChild(e.el); state.enemies.push(e);
      }
      spawnCoin();
    }
  }
  state.time += (dt/60)*1;
}

function start(){
  if (state.running) return;
  state.running = true;
  hudStatus.textContent = 'Jugando';
  last = 0;
  startMusic();
  game.focus();
}

function gameOver(){
  state.running = false;
  hudStatus.textContent = 'Perdiste';
  if (state.time > state.best){
    state.best = state.time;
    localStorage.setItem('bestTime', String(state.best));
  }
  hudBest.textContent = state.best.toFixed(1);
  audio.pause();
}

// Bindings
document.getElementById('btnStart').addEventListener('click', start);
document.getElementById('btnReset').addEventListener('click', () => { reset(); hudStatus.textContent = 'Listo'; });
bgSelect.value = 'grid';
reset();
requestAnimationFrame(loop);
