const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const bestEl = document.getElementById('best');
const restartBtn = document.getElementById('restart');

const GROUND_Y = canvas.height - 68;
const GRAVITY = 0.85;
const JUMP_VELOCITY = -14.5;
const BASE_SPEED = 6;

let score = 0;
let best = Number(localStorage.getItem('geoDashBest') || 0);
let speed = BASE_SPEED;
let running = true;
let levelProgress = 0;

const player = {
  x: 110,
  y: GROUND_Y - 36,
  size: 36,
  vy: 0,
  rotation: 0,
  onGround: true,
};

const obstacles = [];
const particles = [];

function spawnObstacle() {
  const width = 22 + Math.random() * 28;
  const height = 25 + Math.random() * 58;
  obstacles.push({
    x: canvas.width + width,
    y: GROUND_Y - height,
    width,
    height,
  });
}

function addTrail() {
  for (let i = 0; i < 2; i += 1) {
    particles.push({
      x: player.x,
      y: player.y + player.size,
      vx: -Math.random() * 1.4,
      vy: -Math.random() * 1.6,
      life: 20 + Math.random() * 16,
      size: 3 + Math.random() * 3,
    });
  }
}

function resetGame() {
  score = 0;
  speed = BASE_SPEED;
  levelProgress = 0;
  running = true;
  obstacles.length = 0;
  particles.length = 0;

  player.y = GROUND_Y - player.size;
  player.vy = 0;
  player.rotation = 0;
  player.onGround = true;

  restartBtn.hidden = true;
  loop();
}

function jump() {
  if (!running || !player.onGround) return;
  player.vy = JUMP_VELOCITY;
  player.onGround = false;
}

function intersects(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.size > b.x &&
    a.y < b.y + b.height &&
    a.y + a.size > b.y
  );
}

function update() {
  if (!running) return;

  score += 1;
  levelProgress += 1;
  if (levelProgress % 600 === 0) speed += 0.35;

  player.vy += GRAVITY;
  player.y += player.vy;
  if (player.y >= GROUND_Y - player.size) {
    player.y = GROUND_Y - player.size;
    player.vy = 0;
    player.onGround = true;
    player.rotation = 0;
  } else {
    player.rotation += 0.16;
    addTrail();
  }

  if (obstacles.length === 0 || obstacles[obstacles.length - 1].x < canvas.width - (220 + Math.random() * 200)) {
    spawnObstacle();
  }

  obstacles.forEach((obstacle) => {
    obstacle.x -= speed;
  });

  while (obstacles.length && obstacles[0].x + obstacles[0].width < -20) {
    obstacles.shift();
  }

  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.08;
    particle.life -= 1;
  });

  while (particles.length && particles[0].life <= 0) {
    particles.shift();
  }

  for (const obstacle of obstacles) {
    if (intersects(player, obstacle)) {
      running = false;
      best = Math.max(best, score);
      localStorage.setItem('geoDashBest', String(best));
      restartBtn.hidden = false;
      break;
    }
  }
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#17458b');
  gradient.addColorStop(1, '#071025');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.11)';
  for (let x = 0; x < canvas.width; x += 64) {
    const wobble = Math.sin((x + score * 0.25) * 0.03) * 7;
    ctx.fillRect((x - (score * speed * 0.15) % 64), GROUND_Y + wobble, 38, 4);
  }

  ctx.fillStyle = '#12264c';
  ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x + player.size / 2, player.y + player.size / 2);
  ctx.rotate(player.rotation);

  ctx.fillStyle = '#5fe2ff';
  ctx.fillRect(-player.size / 2, -player.size / 2, player.size, player.size);

  ctx.fillStyle = '#001f3d';
  ctx.fillRect(-8, -7, 6, 6);
  ctx.fillRect(2, -7, 6, 6);

  ctx.restore();
}

function drawObstacles() {
  ctx.fillStyle = '#ff4e86';
  obstacles.forEach((obstacle) => {
    ctx.beginPath();
    ctx.moveTo(obstacle.x, obstacle.y + obstacle.height);
    ctx.lineTo(obstacle.x + obstacle.width / 2, obstacle.y);
    ctx.lineTo(obstacle.x + obstacle.width, obstacle.y + obstacle.height);
    ctx.closePath();
    ctx.fill();
  });
}

function drawParticles() {
  particles.forEach((particle) => {
    const alpha = Math.max(0, particle.life / 36);
    ctx.fillStyle = `rgba(198, 240, 255, ${alpha})`;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  });
}

function drawText() {
  scoreEl.textContent = score;
  bestEl.textContent = best;

  if (!running) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 46px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 16);

    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText('Нажми «Рестарт», чтобы попробовать снова', canvas.width / 2, canvas.height / 2 + 28);
  }
}

function render() {
  drawBackground();
  drawParticles();
  drawObstacles();
  drawPlayer();
  drawText();
}

function loop() {
  update();
  render();
  if (running) requestAnimationFrame(loop);
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' || event.code === 'ArrowUp') {
    event.preventDefault();
    jump();
  }
});

canvas.addEventListener('pointerdown', jump);
restartBtn.addEventListener('click', resetGame);

bestEl.textContent = best;
loop();
