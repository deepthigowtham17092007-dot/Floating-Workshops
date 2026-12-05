const canvas = document.querySelector('#game');
const context = canvas.getContext('2d');
const dimensionReadout = document.querySelector('#dimension-readout');
const dimensionName = document.querySelector('#dimension-name');

const width = canvas.width;
const height = canvas.height;
const gravity = 1800;
const moveSpeed = 280;
const moveAcceleration = 1800;
const moveFriction = 2200;
const jumpSpeed = 650;
const maximumFallSpeed = 900;
const jumpBufferDuration = 0.12;
const coyoteTimeDuration = 0.12;
const keys = new Set();
const platforms = [
  { x: 0, y: 472, width, height: 68, kind: 'floor', dimension: null },
  { x: 154, y: 374, width: 178, height: 20, kind: 'wood', dimension: 'orange' },
  { x: 402, y: 310, width: 156, height: 20, kind: 'metal', dimension: 'blue' },
  { x: 650, y: 370, width: 176, height: 20, kind: 'wood', dimension: 'orange' },
  { x: 748, y: 258, width: 122, height: 20, kind: 'metal', dimension: 'blue' },
];

const player = {
  x: 74,
  y: 422,
  width: 30,
  height: 50,
  velocityX: 0,
  velocityY: 0,
  grounded: false,
  facing: 1,
  jumpBuffer: 0,
  coyoteTime: 0,
};

let dimension = 'orange';
let previousTime = 0;

const palettes = {
  orange: {
    sky: '#e8c99a',
    skyShade: '#f0d9b2',
    far: '#a9a77f',
    wall: '#c0a078',
    wallLine: '#9b7c5e',
    accent: '#e67a43',
    platform: '#74553e',
    platformTop: '#ad8053',
    metal: '#687a75',
    player: '#e5723d',
    glow: 'rgba(255, 163, 87, 0.24)',
  },
  blue: {
    sky: '#9bc4ce',
    skyShade: '#c0dadd',
    far: '#738f96',
    wall: '#91adb0',
    wallLine: '#69888d',
    accent: '#3a83b1',
    platform: '#425e66',
    platformTop: '#708e91',
    metal: '#526a78',
    player: '#397fac',
    glow: 'rgba(115, 218, 243, 0.28)',
  },
};

function setDimension(nextDimension) {
  dimension = nextDimension;
  dimensionReadout.dataset.dimension = dimension;
  dimensionName.textContent = dimension.toUpperCase();
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', ' ', 'arrowdown'].includes(key)) {
    event.preventDefault();
  }

  if (event.repeat) return;
  keys.add(key);

  if (key === 'e') {
    setDimension(dimension === 'orange' ? 'blue' : 'orange');
  }

  if ([' ', 'arrowup', 'w'].includes(key)) {
    player.jumpBuffer = jumpBufferDuration;
  }
}

function handleKeyUp(event) {
  keys.delete(event.key.toLowerCase());
}

window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);
window.addEventListener('blur', () => keys.clear());

function update(delta) {
  const movingLeft = keys.has('a') || keys.has('arrowleft');
  const movingRight = keys.has('d') || keys.has('arrowright');
  const horizontalInput = Number(movingRight) - Number(movingLeft);
  const targetVelocityX = horizontalInput * moveSpeed;
  const horizontalChange = (horizontalInput === 0 ? moveFriction : moveAcceleration) * delta;
  player.velocityX = approach(player.velocityX, targetVelocityX, horizontalChange);

  if (player.velocityX !== 0) {
    player.facing = Math.sign(player.velocityX);
  }

  player.jumpBuffer = Math.max(0, player.jumpBuffer - delta);
  player.coyoteTime = player.grounded
    ? coyoteTimeDuration
    : Math.max(0, player.coyoteTime - delta);

  if (player.jumpBuffer > 0 && player.coyoteTime > 0) {
    player.velocityY = -jumpSpeed;
    player.grounded = false;
    player.coyoteTime = 0;
    player.jumpBuffer = 0;
  }

  const previousBottom = player.y + player.height;
  player.x += player.velocityX * delta;
  player.x = Math.max(12, Math.min(width - player.width - 12, player.x));

  player.velocityY = Math.min(maximumFallSpeed, player.velocityY + gravity * delta);
  player.y += player.velocityY * delta;

  if (player.y < 0) {
    player.y = 0;
    player.velocityY = Math.max(0, player.velocityY);
  }

  player.grounded = false;

  if (player.velocityY >= 0) {
    const nextBottom = player.y + player.height;
    for (const platform of platforms) {
      const dimensionMatches = platform.dimension === null || platform.dimension === dimension;
      const overlapsX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      const crossedTop = previousBottom <= platform.y && nextBottom >= platform.y;
      if (dimensionMatches && overlapsX && crossedTop) {
        player.y = platform.y - player.height;
        player.velocityY = 0;
        player.grounded = true;
        break;
      }
    }
  }
}

function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  return Math.max(value - amount, target);
}

function drawBackground(palette) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyShade);
  sky.addColorStop(1, palette.sky);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.fillStyle = palette.glow;
  context.beginPath();
  context.arc(780, 112, 145, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = palette.far;
  context.beginPath();
  context.moveTo(0, 300);
  context.lineTo(115, 240);
  context.lineTo(222, 286);
  context.lineTo(360, 214);
  context.lineTo(485, 284);
  context.lineTo(620, 228);
  context.lineTo(780, 294);
  context.lineTo(930, 222);
  context.lineTo(960, 242);
  context.lineTo(960, 472);
  context.lineTo(0, 472);
  context.closePath();
  context.fill();

  context.fillStyle = palette.wall;
  context.fillRect(0, 0, width, 188);
  context.fillStyle = palette.wallLine;
  context.fillRect(0, 183, width, 6);

  for (let x = 26; x < width; x += 116) {
    context.fillStyle = 'rgba(53, 65, 58, 0.12)';
    context.fillRect(x, 0, 2, 184);
    context.fillStyle = 'rgba(255, 239, 206, 0.16)';
    context.fillRect(x + 3, 0, 1, 184);
  }

  drawWindow(584, 48, palette);
  drawPipework(palette);
  drawWorkshopDetails(palette);
}

function drawWindow(x, y, palette) {
  context.fillStyle = '#536d6d';
  context.fillRect(x - 7, y - 7, 178, 114);
  context.fillStyle = palette.skyShade;
  context.fillRect(x, y, 164, 100);
  context.fillStyle = 'rgba(255, 246, 214, 0.46)';
  context.fillRect(x + 10, y + 9, 144, 82);
  context.strokeStyle = palette.wallLine;
  context.lineWidth = 6;
  context.strokeRect(x, y, 164, 100);
  context.beginPath();
  context.moveTo(x + 82, y);
  context.lineTo(x + 82, y + 100);
  context.moveTo(x, y + 50);
  context.lineTo(x + 164, y + 50);
  context.stroke();
}

function drawPipework(palette) {
  context.strokeStyle = palette.metal;
  context.lineWidth = 12;
  context.beginPath();
  context.moveTo(28, 0);
  context.lineTo(28, 92);
  context.quadraticCurveTo(28, 110, 46, 110);
  context.lineTo(178, 110);
  context.lineTo(178, 164);
  context.moveTo(343, 0);
  context.lineTo(343, 62);
  context.quadraticCurveTo(343, 78, 360, 78);
  context.lineTo(444, 78);
  context.stroke();

  context.fillStyle = palette.accent;
  context.fillRect(20, 72, 16, 8);
  context.fillRect(336, 50, 14, 8);
  context.fillStyle = '#e5c794';
  context.fillRect(25, 73, 5, 6);
  context.fillRect(340, 51, 5, 6);
}

function drawWorkshopDetails(palette) {
  context.fillStyle = '#53605b';
  context.fillRect(72, 220, 112, 78);
  context.fillStyle = '#d7bd91';
  context.fillRect(78, 226, 100, 66);
  context.fillStyle = palette.accent;
  context.fillRect(78, 226, 100, 8);
  context.fillStyle = '#53605b';
  context.fillRect(90, 246, 12, 12);
  context.fillRect(112, 246, 12, 12);
  context.fillRect(134, 246, 12, 12);
  context.fillStyle = '#9b7656';
  context.fillRect(92, 271, 68, 4);

  context.fillStyle = '#4d5e59';
  context.fillRect(846, 148, 58, 34);
  context.fillStyle = '#d7bd91';
  context.fillRect(851, 153, 48, 24);
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(874, 165, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#f0d8a5';
  context.beginPath();
  context.arc(874, 165, 3, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#9b7656';
  context.fillRect(220, 330, 58, 40);
  context.fillRect(228, 320, 42, 10);
  context.strokeStyle = '#6d573f';
  context.lineWidth = 3;
  context.strokeRect(220, 330, 58, 40);
  context.fillStyle = '#c7975d';
  context.fillRect(230, 339, 16, 9);
  context.fillRect(251, 339, 17, 9);

  context.fillStyle = '#73847a';
  context.fillRect(870, 329, 16, 42);
  context.fillStyle = '#cf9d5d';
  context.fillRect(865, 324, 26, 8);
  context.fillStyle = '#394c4b';
  context.fillRect(874, 371, 8, 10);
}

function drawPlatforms(palette) {
  for (const platform of platforms) {
    const isMetal = platform.kind === 'metal';
    const isActive = platform.dimension === null || platform.dimension === dimension;
    const platformPalette = platform.dimension === null ? palette : palettes[platform.dimension];
    context.globalAlpha = isActive ? 1 : 0.28;
    context.fillStyle = isMetal ? platformPalette.metal : platformPalette.platform;
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle = isMetal ? '#a4b8aa' : platformPalette.platformTop;
    context.fillRect(platform.x, platform.y, platform.width, 6);
    context.fillStyle = platform.dimension === null ? palette.accent : platformPalette.accent;
    context.fillRect(platform.x, platform.y, platform.width, 3);

    if (platform.kind === 'floor') {
      context.fillStyle = 'rgba(32, 43, 40, 0.2)';
      for (let x = 0; x < width; x += 48) {
        context.fillRect(x, platform.y + 24, 28, 3);
      }
    } else {
      context.fillStyle = 'rgba(34, 43, 40, 0.35)';
      for (let x = platform.x + 14; x < platform.x + platform.width - 8; x += 38) {
        context.fillRect(x, platform.y + 10, 4, 4);
      }
      context.fillStyle = 'rgba(60, 63, 53, 0.32)';
      context.fillRect(platform.x + 12, platform.y + platform.height, 5, 13);
      context.fillRect(platform.x + platform.width - 18, platform.y + platform.height, 5, 13);
    }

    context.globalAlpha = 1;
  }
}

function drawPlayer(palette, time) {
  const bob = player.grounded && Math.abs(player.velocityX) > 0 ? Math.sin(time / 75) * 2 : 0;
  const x = Math.round(player.x);
  const y = Math.round(player.y + bob);
  const centerX = x + player.width / 2;

  context.fillStyle = 'rgba(39, 48, 43, 0.22)';
  context.beginPath();
  context.ellipse(centerX, player.y + player.height + 3, 18, 5, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#344341';
  context.fillRect(x + 5, y + 37, 8, 12);
  context.fillRect(x + 18, y + 37, 8, 12);
  context.fillStyle = '#283b3c';
  context.fillRect(x + 3, y + 46, 11, 4);
  context.fillRect(x + 17, y + 46, 11, 4);

  context.fillStyle = palette.player;
  context.fillRect(x + 3, y + 16, 24, 23);
  context.fillStyle = '#f0d7aa';
  context.fillRect(x + 4, y + 21, 22, 3);
  context.fillStyle = '#384b49';
  context.fillRect(x + (player.facing > 0 ? 9 : 18), y + 28, 5, 4);
  context.fillStyle = '#d6a86e';
  context.fillRect(x + 5, y + 2, 20, 16);
  context.fillStyle = '#42524c';
  context.fillRect(x + 3, y, 24, 6);
  context.fillRect(x + 1, y + 5, 7, 4);
  context.fillStyle = '#f1ead3';
  context.fillRect(x + (player.facing > 0 ? 17 : 9), y + 8, 4, 4);
}

function draw(time) {
  const palette = palettes[dimension];
  context.clearRect(0, 0, width, height);
  drawBackground(palette);
  drawPlatforms(palette);
  drawPlayer(palette, time);
}

function frame(time) {
  const delta = Math.min((time - previousTime) / 1000 || 0, 0.033);
  previousTime = time;
  update(delta);
  draw(time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
