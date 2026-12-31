const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const groundY = 700;

const bird = {
  x: 116,
  y: 330,
  radius: 16,
  velocity: 0,
  rotation: 0,
};

let pipes = [];
let state = "ready";
let score = 0;
let best = Number(localStorage.getItem("flappy-best") || 0);
let groundOffset = 0;
let lastTime = 0;
let pipeTimer = 0;
let flash = 0;

const colors = {
  sky: "#70c5ce",
  pipe: "#55b94d",
  pipeDark: "#398e35",
  pipeLight: "#86d96c",
  ground: "#ded895",
};

function resetGame() {
  bird.y = 330;
  bird.velocity = 0;
  bird.rotation = 0;
  pipes = [];
  score = 0;
  pipeTimer = 0;
  flash = 0;
  state = "ready";
}

function startOrFlap() {
  if (state === "ready") {
    state = "playing";
    bird.velocity = -7.2;
  } else if (state === "playing") {
    bird.velocity = -7.2;
  } else if (state === "gameover") {
    resetGame();
  }
}

function spawnPipe() {
  const gap = 180;
  const minTop = 95;
  const maxTop = groundY - gap - 95;
  const top = minTop + Math.random() * (maxTop - minTop);
  pipes.push({ x: W + 20, width: 74, top, gap, scored: false });
}

function update(dt) {
  const step = dt / 16.67;
  groundOffset = (groundOffset + 2.5 * step) % 36;

  if (state === "ready") {
    bird.y = 330 + Math.sin(performance.now() / 220) * 8;
    bird.rotation = 0;
    return;
  }

  if (state !== "playing") {
    bird.velocity += 0.42 * step;
    bird.y += bird.velocity * step;
    if (bird.y + bird.radius > groundY) {
      bird.y = groundY - bird.radius;
      bird.velocity = 0;
    }
    bird.rotation = Math.min(1.45, bird.rotation + 0.08 * step);
    if (flash > 0) flash -= step;
    return;
  }

  bird.velocity += 0.46 * step;
  bird.y += bird.velocity * step;
  bird.rotation = Math.max(-0.5, Math.min(1.45, bird.velocity / 9));

  pipeTimer += dt;
  if (pipeTimer >= 1450) {
    spawnPipe();
    pipeTimer = 0;
  }

  for (const pipe of pipes) {
    pipe.x -= 3.15 * step;
    if (!pipe.scored && pipe.x + pipe.width < bird.x) {
      pipe.scored = true;
      score++;
      if (score > best) {
        best = score;
        localStorage.setItem("flappy-best", String(best));
      }
    }
  }
  pipes = pipes.filter((pipe) => pipe.x + pipe.width > -10);

  if (bird.y + bird.radius >= groundY) {
    bird.y = groundY - bird.radius;
    endGame();
  }
  if (bird.y - bird.radius <= 0) {
    bird.y = bird.radius;
    bird.velocity = 0;
  }

  for (const pipe of pipes) {
    if (circleRectCollision(bird.x, bird.y, bird.radius - 3, pipe.x, 0, pipe.width, pipe.top) ||
        circleRectCollision(bird.x, bird.y, bird.radius - 3, pipe.x, pipe.top + pipe.gap, pipe.width, groundY - pipe.top - pipe.gap)) {
      endGame();
      break;
    }
  }

  if (flash > 0) flash -= step;
}

function endGame() {
  if (state !== "playing") return;
  state = "gameover";
  flash = 12;
  bird.velocity = -5.2;
}

function circleRectCollision(cx, cy, radius, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function drawCloud(x, y, scale = 1) {
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.beginPath();
  ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 22 * scale, y - 8 * scale, 24 * scale, 0, Math.PI * 2);
  ctx.arc(x + 48 * scale, y, 19 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1 * scale, y, 51 * scale, 15 * scale);
}

function drawBackground() {
  ctx.fillStyle = colors.sky;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#63b7b8";
  ctx.globalAlpha = 0.45;
  for (let i = -1; i < 5; i++) {
    const x = i * 115 - ((groundOffset * 0.18) % 115);
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x + 60, 520);
    ctx.lineTo(x + 110, groundY);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawCloud(30, 155, 0.85);
  drawCloud(260, 210, 1);
  drawCloud(120, 470, 0.65);

  ctx.fillStyle = "#70a05a";
  ctx.fillRect(0, groundY - 28, W, 28);
  ctx.fillStyle = "#93c76a";
  ctx.fillRect(0, groundY - 34, W, 8);

  ctx.fillStyle = "#5aa150";
  for (let x = -groundOffset; x < W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, groundY - 34);
    ctx.lineTo(x + 18, groundY - 34);
    ctx.lineTo(x + 4, groundY - 28);
    ctx.lineTo(x - 14, groundY - 28);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPipe(pipe) {
  ctx.fillStyle = colors.pipe;
  ctx.fillRect(pipe.x, 0, pipe.width, pipe.top);
  ctx.fillStyle = colors.pipeLight;
  ctx.fillRect(pipe.x + 8, 0, 12, pipe.top);
  ctx.fillStyle = colors.pipeDark;
  ctx.fillRect(pipe.x + pipe.width - 12, 0, 12, pipe.top);

  ctx.fillStyle = colors.pipe;
  ctx.fillRect(pipe.x - 5, pipe.top - 32, pipe.width + 10, 32);
  ctx.fillStyle = colors.pipeLight;
  ctx.fillRect(pipe.x + 3, pipe.top - 32, 12, 32);
  ctx.fillStyle = colors.pipeDark;
  ctx.fillRect(pipe.x + pipe.width - 5, pipe.top - 32, 12, 32);

  const bottomY = pipe.top + pipe.gap;
  ctx.fillStyle = colors.pipe;
  ctx.fillRect(pipe.x, bottomY, pipe.width, groundY - bottomY);
  ctx.fillStyle = colors.pipeLight;
  ctx.fillRect(pipe.x + 8, bottomY, 12, groundY - bottomY);
  ctx.fillStyle = colors.pipeDark;
  ctx.fillRect(pipe.x + pipe.width - 12, bottomY, 12, groundY - bottomY);

  ctx.fillStyle = colors.pipe;
  ctx.fillRect(pipe.x - 5, bottomY, pipe.width + 10, 32);
  ctx.fillStyle = colors.pipeLight;
  ctx.fillRect(pipe.x + 3, bottomY, 12, 32);
  ctx.fillStyle = colors.pipeDark;
  ctx.fillRect(pipe.x + pipe.width - 5, bottomY, 12, 32);

  ctx.strokeStyle = "#2d7429";
  ctx.lineWidth = 3;
  ctx.strokeRect(pipe.x, 0, pipe.width, pipe.top);
  ctx.strokeRect(pipe.x - 5, pipe.top - 32, pipe.width + 10, 32);
  ctx.strokeRect(pipe.x, bottomY, pipe.width, groundY - bottomY);
  ctx.strokeRect(pipe.x - 5, bottomY, pipe.width + 10, 32);
}

function drawBird() {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.rotation);

  ctx.fillStyle = "#f4c542";
  ctx.strokeStyle = "#593e20";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f7df62";
  ctx.beginPath();
  ctx.ellipse(-8, 3, 11, 7, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(9, -7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#263238";
  ctx.beginPath();
  ctx.arc(12, -7, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ed7b2c";
  ctx.beginPath();
  ctx.moveTo(10, 2);
  ctx.lineTo(30, 7);
  ctx.lineTo(10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawGround() {
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = "#b8c76d";
  ctx.fillRect(0, groundY, W, 8);
  ctx.fillStyle = "#a58e58";
  ctx.fillRect(0, groundY + 8, W, 4);

  ctx.fillStyle = "#cbd58a";
  for (let x = -groundOffset - 20; x < W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 12);
    ctx.lineTo(x + 16, groundY + 12);
    ctx.lineTo(x + 28, H);
    ctx.lineTo(x + 12, H);
    ctx.closePath();
    ctx.fill();
  }
}

function drawText(text, x, y, size, color = "#fff", stroke = "#000") {
  ctx.font = `900 ${size}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 10);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawPanel() {
  ctx.fillStyle = "rgba(222, 216, 149, 0.97)";
  ctx.strokeStyle = "#6f4e31";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(70, 260, 292, 230, 16);
  ctx.fill();
  ctx.stroke();

  drawText("GAME OVER", W / 2, 305, 38, "#fff", "#5e3d2d");
  drawText("Điểm", 145, 355, 20, "#fff", "#6f4e31");
  drawText(String(score), 145, 395, 44, "#fff", "#6f4e31");
  drawText("Kỷ lục", 287, 355, 20, "#fff", "#6f4e31");
  drawText(String(best), 287, 395, 44, "#fff", "#6f4e31");

  ctx.fillStyle = "#f2a93b";
  ctx.strokeStyle = "#6f4e31";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(133, 440, 166, 44, 10);
  ctx.fill();
  ctx.stroke();
  drawText("CHƠI LẠI", W / 2, 462, 21, "#fff", "#6f4e31");
}

function drawReady() {
  drawText("FLAPPY BIRD", W / 2, 210, 43, "#fff", "#4b7e82");

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.strokeStyle = "#6f4e31";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(91, 410, 250, 82, 14);
  ctx.fill();
  ctx.stroke();

  drawText("NHẤN ĐỂ BAY", W / 2, 450, 24, "#f3a83a", "#6f4e31");
}

function draw() {
  drawBackground();
  for (const pipe of pipes) drawPipe(pipe);
  drawGround();
  drawBird();

  if (state === "playing") {
    drawText(String(score), W / 2, 95, 58, "#fff", "#4b7e82");
  } else if (state === "ready") {
    drawReady();
  } else if (state === "gameover") {
    drawPanel();
  }

  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.65, flash / 12)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function loop(timestamp) {
  const dt = Math.min(32, timestamp - lastTime || 16.67);
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  startOrFlap();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    startOrFlap();
  }
});

resetGame();
requestAnimationFrame(loop);
