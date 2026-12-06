const canvas = document.querySelector('#game');
let context = canvas.getContext('2d');
const dimensionReadout = document.querySelector('#dimension-readout');
const dimensionName = document.querySelector('#dimension-name');
const levelNumber = document.querySelector('#level-number');
const frameStampLabel = document.querySelector('#frame-stamp-label');
const frameStampScene = document.querySelector('#frame-stamp-scene');
const objectiveTitle = document.querySelector('#objective-title');
const objectiveDescription = document.querySelector('#objective-description');
const hintText = document.querySelector('#hint-text');
const hintButton = document.querySelector('#hint-button');
const partsCount = document.querySelector('#parts-count');
const assemblyCount = document.querySelector('#assembly-count');
const gameMessage = document.querySelector('#game-message');
const puzzleProgress = document.querySelector('#puzzle-progress');
const progressLabel = document.querySelector('#progress-label');
const completionOverlay = document.querySelector('#completion-overlay');
const completionKicker = document.querySelector('#completion-kicker');
const completionTitle = document.querySelector('#completion-title');
const completionDescription = document.querySelector('#completion-description');
const completionCollected = document.querySelector('#completion-collected');
const completionAssembled = document.querySelector('#completion-assembled');
const levelActionButton = document.querySelector('#level-action-button');
const restartButton = document.querySelector('#restart-button');
const restartLevelButton = document.querySelector('#restart-level-button');
const soundToggle = document.querySelector('#sound-toggle');

const width = canvas.width;
const height = canvas.height;
const roomCanvases = {
  orange: document.createElement('canvas'),
  blue: document.createElement('canvas'),
};

for (const roomCanvas of Object.values(roomCanvases)) {
  roomCanvas.width = width;
  roomCanvas.height = height;
}

const roomContexts = {
  orange: roomCanvases.orange.getContext('2d'),
  blue: roomCanvases.blue.getContext('2d'),
};

const gravity = 1800;
const moveSpeed = 280;
const moveAcceleration = 1800;
const moveFriction = 2200;
const jumpSpeed = 650;
const maximumFallSpeed = 900;
const jumpBufferDuration = 0.12;
const coyoteTimeDuration = 0.12;
const landingAnimationDuration = 0.28;
const keys = new Set();
const platformLayouts = [
  [
    { id: 'floor', x: 0, y: 472, width, height: 68, kind: 'floor', dimension: null },
    {
      id: 'orange-lift',
      x: 110,
      previousX: 110,
      y: 400,
      width: 160,
      height: 20,
      kind: 'wood',
      dimension: 'orange',
      drift: { minX: 110, maxX: 330, speed: 42, direction: 1, progress: 0, pauseRemaining: 0, pauseDuration: 0.85 },
    },
    {
      id: 'blue-lift',
      x: 360,
      previousX: 360,
      y: 340,
      width: 160,
      height: 20,
      kind: 'metal',
      dimension: 'blue',
      drift: { minX: 360, maxX: 460, speed: 36, direction: 1, progress: 0, pauseRemaining: 0, pauseDuration: 0.85 },
    },
    { id: 'orange-dock', x: 580, y: 382, width: 170, height: 20, kind: 'wood', dimension: 'orange' },
    { id: 'blue-overlook', x: 730, y: 292, width: 150, height: 20, kind: 'metal', dimension: 'blue' },
  ],
  [
    { id: 'floor', x: 0, y: 472, width, height: 68, kind: 'floor', dimension: null },
    { id: 'engine-entry', x: 105, y: 408, width: 150, height: 20, kind: 'wood', dimension: 'orange' },
    { id: 'phase-step', x: 290, y: 354, width: 150, height: 20, kind: 'metal', dimension: 'blue' },
    {
      id: 'engine-lift',
      x: 460,
      previousX: 460,
      y: 302,
      width: 150,
      height: 20,
      kind: 'wood',
      dimension: 'orange',
      drift: { minX: 450, maxX: 510, speed: 32, direction: 1, progress: 0, pauseRemaining: 0, pauseDuration: 0.75 },
    },
    { id: 'crystal-deck', x: 640, y: 354, width: 150, height: 20, kind: 'metal', dimension: 'blue' },
    { id: 'coil-deck', x: 805, y: 408, width: 130, height: 20, kind: 'metal', dimension: 'blue' },
  ],
];

const parts = [
  { id: 'copper-valve', name: 'Copper valve', dimension: 'orange', hints: ['ride the low Orange lift near the starting dock', 'ride the Orange entry platform near the starting dock'], platformIds: ['orange-lift', 'engine-entry'], offsets: [64, 64], width: 18, height: 20, x: 0, y: 0, collected: false },
  { id: 'brass-gear', name: 'Brass gear', dimension: 'orange', hints: ['jump onto the Orange dock on the right', 'jump onto the Orange engine lift'], platformIds: ['orange-dock', 'engine-lift'], offsets: [90, 104], width: 18, height: 20, x: 0, y: 0, collected: false },
  { id: 'resonance-crystal', name: 'Resonance crystal', dimension: 'blue', hints: ['ride the drifting Blue platform near the center', 'reach the Blue crystal deck just beyond the engine lift'], platformIds: ['blue-lift', 'crystal-deck'], offsets: [28, 62], width: 18, height: 20, x: 0, y: 0, collected: false },
  { id: 'phase-coil', name: 'Phase coil', dimension: 'blue', hints: ['jump to the Blue overlook in the upper-right', 'jump onto the final Blue coil deck at the right'], platformIds: ['blue-overlook', 'coil-deck'], offsets: [52, 52], width: 18, height: 20, x: 0, y: 0, collected: false },
];

const levels = [
  {
    title: 'RESTORE THE SKYDOCK',
    sceneName: 'SKYDOCK',
    description: 'Move with A/D or ←/→; jump with Space, W, or ↑. Collect all four parts across both dimensions, then assemble them at the bench.',
    partIds: ['copper-valve', 'brass-gear', 'resonance-crystal', 'phase-coil'],
    collectionHint: 'across both dimensions',
    completionKicker: 'SKYDOCK RESTORED',
    completionDescription: 'All four parts are assembled. The Sky dock is restored, and Level 2 is unlocked.',
  },
  {
    title: 'REPAIR THE BLUE PHASE ENGINE',
    sceneName: 'PHASE ENGINE',
    description: 'Switch dimensions with E to cross the engine route. Collect the Resonance crystal and Phase coil in Blue, then assemble both at the bench.',
    partIds: ['resonance-crystal', 'phase-coil'],
    collectionHint: 'in the Blue dimension',
    completionKicker: 'PHASE ENGINE ONLINE',
    completionDescription: 'Both Blue components are assembled. The phase engine is online and the workshop network is restored.',
  },
];

let currentLevelIndex = 0;
let unlockedLevelIndex = 0;
let platforms = platformLayouts[currentLevelIndex];
let requiredParts = levels[0].partIds.length;
const assemblyArea = { x: 820, y: 400, width: 140, height: 72 };
let collectedParts = 0;
let assembledParts = 0;
let assemblyRequested = false;
let messageTimeRemaining = 0;
let levelComplete = false;
let soundEnabled = true;
let audioContext = null;
const activeOscillators = new Set();
const collectionEffects = [];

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
  groundedPlatform: null,
  walkPhase: 0,
  walkAmount: 0,
  landingImpact: 0,
  landingTimer: landingAnimationDuration,
};

let dimension = 'orange';
let previousTime = 0;
let dimensionTransition = null;

const palettes = {
  orange: {
    sky: '#e8c99a',
    skyShade: '#f0d9b2',
    skyGlow: '#f7e2b9',
    cloud: '#f4dfb6',
    far: '#a9a77f',
    island: '#65736a',
    islandTop: '#9e9c73',
    wall: '#c0a078',
    wallLight: '#ddbd8d',
    wallShadow: '#876d55',
    wallLine: '#9b7c5e',
    accent: '#e67a43',
    accentLight: '#f2b15f',
    platform: '#74553e',
    platformTop: '#ad8053',
    metal: '#687a75',
    metalLight: '#b5b99c',
    floor: '#6f6954',
    player: '#e5723d',
    glow: 'rgba(255, 163, 87, 0.24)',
  },
  blue: {
    sky: '#9bc4ce',
    skyShade: '#c0dadd',
    skyGlow: '#e0e8ce',
    cloud: '#dce9da',
    far: '#738f96',
    island: '#4d707a',
    islandTop: '#8da99c',
    wall: '#91adb0',
    wallLight: '#b7ccbf',
    wallShadow: '#587781',
    wallLine: '#69888d',
    accent: '#3a83b1',
    accentLight: '#87c9d8',
    platform: '#425e66',
    platformTop: '#708e91',
    metal: '#526a78',
    metalLight: '#c0d3bd',
    floor: '#4b6870',
    player: '#397fac',
    glow: 'rgba(115, 218, 243, 0.28)',
  },
};

function setDimension(nextDimension) {
  if (nextDimension === dimension) return;

  const previousDimension = dimension;
  dimension = nextDimension;
  dimensionTransition = {
    from: previousDimension,
    to: nextDimension,
    startedAt: performance.now(),
    duration: 360,
  };
  dimensionReadout.dataset.dimension = dimension;
  dimensionName.textContent = dimension.toUpperCase();
  playSound('dimension');
  const dimensionLabel = dimension[0].toUpperCase() + dimension.slice(1);
  showGameMessage(`Switched to ${dimensionLabel} dimension. ${dimensionLabel} platforms are now solid.`, 'dimension');
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', ' ', 'arrowdown'].includes(key)) {
    event.preventDefault();
  }

  if (event.repeat) return;

  if (key === 'r') {
    restartGame();
    return;
  }

  if (levelComplete) {
    return;
  }

  keys.add(key);

  if (key === 'e') {
    setDimension(dimension === 'orange' ? 'blue' : 'orange');
  }

  if ([' ', 'arrowup', 'w'].includes(key)) {
    player.jumpBuffer = jumpBufferDuration;
  }

  if (key === 'f') {
    event.preventDefault();
    assemblyRequested = true;
  }
}

function handleKeyUp(event) {
  keys.delete(event.key.toLowerCase());
}

window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);
window.addEventListener('blur', () => keys.clear());
restartButton.addEventListener('click', restartGame);
restartLevelButton.addEventListener('click', restartGame);
levelActionButton.addEventListener('click', startNextLevel);
soundToggle.addEventListener('click', toggleSound);
hintButton.addEventListener('click', showPuzzleHint);
updateSoundControl();

function toggleSound() {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) {
    for (const oscillator of activeOscillators) {
      oscillator.stop();
    }
    activeOscillators.clear();
  }
  updateSoundControl();
}

function updateSoundControl() {
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  soundToggle.dataset.sound = soundEnabled ? 'on' : 'muted';
  soundToggle.textContent = soundEnabled ? 'SOUND ON' : 'SOUND MUTED';
  soundToggle.title = soundEnabled
    ? 'Sound effects are on. Mute sound effects.'
    : 'Sound effects are muted. Turn sound effects on.';
}

function playSound(type) {
  if (!soundEnabled) return;

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return;

  const sounds = {
    collect: [
      { frequency: 620, endFrequency: 860, delay: 0, duration: 0.12, volume: 0.09 },
      { frequency: 900, endFrequency: 1120, delay: 0.09, duration: 0.14, volume: 0.06 },
    ],
    dimension: [
      { frequency: 360, endFrequency: 560, delay: 0, duration: 0.16, volume: 0.07 },
      { frequency: 560, endFrequency: 760, delay: 0.1, duration: 0.18, volume: 0.05 },
    ],
    complete: [
      { frequency: 520, endFrequency: 650, delay: 0, duration: 0.2, volume: 0.07 },
      { frequency: 660, endFrequency: 820, delay: 0.14, duration: 0.24, volume: 0.07 },
      { frequency: 820, endFrequency: 1040, delay: 0.3, duration: 0.42, volume: 0.08 },
    ],
  };

  try {
    if (!audioContext) audioContext = new AudioContextConstructor();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => undefined);

    const startTime = audioContext.currentTime;
    for (const note of sounds[type] || []) {
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const noteStart = startTime + note.delay;
      const noteEnd = noteStart + note.duration;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(note.frequency, noteStart);
      oscillator.frequency.exponentialRampToValueAtTime(note.endFrequency, noteEnd);
      volume.gain.setValueAtTime(0.0001, noteStart);
      volume.gain.exponentialRampToValueAtTime(note.volume, noteStart + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.onended = () => activeOscillators.delete(oscillator);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd);
      activeOscillators.add(oscillator);
    }
  } catch {
    audioContext = null;
  }
}

function updatePlatforms(delta) {
  for (const platform of platforms) {
    platform.previousX = platform.x;

    if (!platform.drift) continue;

    const drift = platform.drift;
    if (drift.pauseRemaining > 0) {
      drift.pauseRemaining = Math.max(0, drift.pauseRemaining - delta);
      continue;
    }

    const travelDistance = drift.maxX - drift.minX;
    const travelDuration = Math.PI * travelDistance / (2 * drift.speed);
    drift.progress = Math.min(1, drift.progress + delta / travelDuration);
    const easedProgress = (1 - Math.cos(drift.progress * Math.PI)) / 2;
    const travelProgress = drift.direction > 0 ? easedProgress : 1 - easedProgress;
    platform.x = drift.minX + travelDistance * travelProgress;

    if (drift.progress >= 1) {
      drift.direction *= -1;
      drift.progress = 0;
      drift.pauseRemaining = drift.pauseDuration;
    }
  }
}

function update(delta) {
  if (levelComplete) return;

  const wasGrounded = player.grounded;
  player.landingTimer = Math.min(landingAnimationDuration, player.landingTimer + delta);
  if (player.landingTimer >= landingAnimationDuration) {
    player.landingImpact = 0;
  }

  updateGameMessage(delta);
  updateCollectionEffects(delta);

  const standingPlatform = player.groundedPlatform;
  if (
    player.grounded &&
    standingPlatform &&
    (standingPlatform.dimension === null || standingPlatform.dimension === dimension)
  ) {
    player.x += standingPlatform.x - standingPlatform.previousX;
  }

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
  player.groundedPlatform = null;

  if (player.velocityY >= 0) {
    const nextBottom = player.y + player.height;
    let landingPlatform = null;

    for (const platform of platforms) {
      const dimensionMatches = platform.dimension === null || platform.dimension === dimension;
      const overlapsX = overlapsPlatformHorizontally(player.x, platform);
      const crossedTop = previousBottom <= platform.y && nextBottom >= platform.y;
      if (dimensionMatches && overlapsX && crossedTop && (!landingPlatform || platform.y < landingPlatform.y)) {
        landingPlatform = platform;
      }
    }

    if (landingPlatform) {
      if (!wasGrounded && player.velocityY > 90) {
        player.landingImpact = Math.min(1, Math.max(0.25, player.velocityY / maximumFallSpeed));
        player.landingTimer = 0;
      }
      player.y = landingPlatform.y - player.height;
      player.velocityY = 0;
      player.grounded = true;
      player.groundedPlatform = landingPlatform;
    }
  }

  updateCollectibles();
  processAssemblyRequest();

  const isWalking = player.grounded && Math.abs(player.velocityX) > 15;
  player.walkAmount = approach(player.walkAmount, isWalking ? 1 : 0, delta * 8);
  if (isWalking) {
    const speedRatio = Math.min(1, Math.abs(player.velocityX) / moveSpeed);
    player.walkPhase = (player.walkPhase + delta * (9 + speedRatio * 7)) % (Math.PI * 2);
  }
}

function updateGameMessage(delta) {
  if (messageTimeRemaining <= 0) return;

  messageTimeRemaining = Math.max(0, messageTimeRemaining - delta);
  if (messageTimeRemaining === 0) {
    gameMessage.hidden = true;
  }
}

function showGameMessage(message, kind = 'info', duration = 2.4) {
  gameMessage.textContent = message;
  gameMessage.dataset.kind = kind;
  gameMessage.hidden = false;
  messageTimeRemaining = duration;
}

function showPuzzleHint() {
  if (levelComplete) return;

  const level = levels[currentLevelIndex];
  const missingParts = level.partIds
    .map((partId) => parts.find((part) => part.id === partId))
    .filter((part) => part && !part.collected);

  if (missingParts.length === 0) {
    if (assembledParts < requiredParts && isPlayerAtAssemblyArea()) {
      hintText.textContent = `You are at the assembly bench. Press F to assemble a part (${assembledParts}/${requiredParts} assembled).`;
    } else if (assembledParts < requiredParts) {
      hintText.textContent = `All parts are collected. Head to the assembly bench on the far right and press F to assemble them (${assembledParts}/${requiredParts} assembled).`;
    } else {
      hintText.textContent = 'All parts are assembled. The workshop is restored!';
    }
    return;
  }

  const nextPart = missingParts.find((part) => part.dimension === dimension);
  if (!nextPart) {
    const nextDimensionPart = missingParts[0];
    const targetDimension = nextDimensionPart.dimension[0].toUpperCase() + nextDimensionPart.dimension.slice(1);
    hintText.textContent = `${nextDimensionPart.name} is in the ${targetDimension} dimension: ${nextDimensionPart.hints[currentLevelIndex]}. Press E to switch; only platforms in your current dimension are solid.`;
    return;
  }

  const partDimension = nextPart.dimension[0].toUpperCase() + nextPart.dimension.slice(1);
  hintText.textContent = `${nextPart.name} is in the ${partDimension} dimension: ${nextPart.hints[currentLevelIndex]}. Move and jump into its glowing marker to collect it.`;
}

function updatePartsHud() {
  partsCount.textContent = `${collectedParts} / ${requiredParts}`;
  assemblyCount.textContent = `ASSEMBLED ${assembledParts} / ${requiredParts}`;
  const completedSteps = collectedParts + assembledParts;
  const totalSteps = requiredParts * 2;
  puzzleProgress.max = totalSteps;
  puzzleProgress.value = completedSteps;
  puzzleProgress.setAttribute(
    'aria-valuetext',
    `${collectedParts} of ${requiredParts} parts collected and ${assembledParts} of ${requiredParts} parts assembled`,
  );
  puzzleProgress.textContent = `${completedSteps} of ${totalSteps} objective steps complete`;
  progressLabel.textContent = `${completedSteps} / ${totalSteps}`;
}

function updateCollectibles() {
  for (const part of parts) {
    const platform = getPartPlatform(part);
    part.x = platform.x + part.offsets[currentLevelIndex];
    part.y = platform.y - part.height + 2;

    if (!levels[currentLevelIndex].partIds.includes(part.id) || part.collected || part.dimension !== dimension) continue;

    const touching =
      player.x < part.x + part.width &&
      player.x + player.width > part.x &&
      player.y < part.y + part.height &&
      player.y + player.height > part.y;

    if (touching) {
      part.collected = true;
      collectedParts += 1;
      collectionEffects.push({
        x: part.x + part.width / 2,
        y: part.y + part.height / 2,
        dimension: part.dimension,
        age: 0,
        duration: 0.55,
      });
      updatePartsHud();
      partsCount.classList.remove('is-updated');
      void partsCount.offsetWidth;
      partsCount.classList.add('is-updated');
      playSound('collect');
      if (collectedParts === requiredParts) {
        showGameMessage(`All ${requiredParts} parts collected! Return to the assembly bench and press F to assemble them.`, 'collected', 4);
      } else {
        const remainingParts = requiredParts - collectedParts;
        showGameMessage(
          `Collected ${part.name} (${collectedParts}/${requiredParts}). Find ${remainingParts} more part${remainingParts === 1 ? '' : 's'} ${levels[currentLevelIndex].collectionHint}.`,
          'collected',
          3.2,
        );
      }
    }
  }
}

function getPartPlatform(part) {
  const platformId = part.platformIds[currentLevelIndex];
  const platform = platforms.find((item) => item.id === platformId);
  if (!platform) {
    throw new Error(`No platform found for ${part.name} in level ${currentLevelIndex + 1}.`);
  }
  return platform;
}

function updateCollectionEffects(delta) {
  for (const effect of collectionEffects) {
    effect.age += delta;
  }

  for (let index = collectionEffects.length - 1; index >= 0; index -= 1) {
    if (collectionEffects[index].age >= collectionEffects[index].duration) {
      collectionEffects.splice(index, 1);
    }
  }
}

function isPlayerAtAssemblyArea() {
  return (
    player.x < assemblyArea.x + assemblyArea.width &&
    player.x + player.width > assemblyArea.x &&
    player.y < assemblyArea.y + assemblyArea.height &&
    player.y + player.height > assemblyArea.y
  );
}

function processAssemblyRequest() {
  if (!assemblyRequested) return;
  assemblyRequested = false;

  if (!isPlayerAtAssemblyArea()) {
    showGameMessage('The assembly bench is on the far right. Move there and press F to assemble a collected part.', 'info', 3);
    return;
  }

  if (assembledParts >= requiredParts) {
    showGameMessage('All parts for this level are assembled!', 'complete', 4);
    return;
  }

  if (assembledParts >= collectedParts) {
    showGameMessage('No parts ready to assemble. Collect a part first, then return to the bench and press F.', 'info', 3);
    return;
  }

  assembledParts += 1;
  updatePartsHud();

  if (assembledParts === requiredParts) {
    completeLevel();
  } else {
    const remainingParts = requiredParts - assembledParts;
    const partsToCollect = requiredParts - collectedParts;
    const nextStep = partsToCollect > 0
      ? `Collect ${partsToCollect} more part${partsToCollect === 1 ? '' : 's'}, then return here.`
      : `${remainingParts} more to assemble and restore the Sky dock.`;
    showGameMessage(`Part assembled (${assembledParts}/${requiredParts}). ${nextStep}`, 'assembled', 3);
  }
}

function completeLevel() {
  levelComplete = true;
  unlockedLevelIndex = Math.max(unlockedLevelIndex, Math.min(currentLevelIndex + 1, levels.length - 1));
  playSound('complete');
  keys.clear();
  messageTimeRemaining = 0;
  gameMessage.hidden = true;
  hintButton.disabled = true;
  completionKicker.textContent = levels[currentLevelIndex].completionKicker;
  completionTitle.textContent = `LEVEL ${currentLevelIndex + 1} COMPLETE`;
  completionCollected.textContent = `${collectedParts} / ${requiredParts}`;
  completionAssembled.textContent = `${assembledParts} / ${requiredParts}`;
  const congratulations = `Congratulations! ${levels[currentLevelIndex].completionDescription}`;
  completionDescription.textContent = currentLevelIndex === levels.length - 1
    ? `${congratulations} All levels complete!`
    : congratulations;
  levelActionButton.hidden = currentLevelIndex >= unlockedLevelIndex;
  levelActionButton.textContent = `CONTINUE TO LEVEL ${currentLevelIndex + 2}`;
  restartButton.textContent = `REPLAY LEVEL ${currentLevelIndex + 1}`;
  completionOverlay.hidden = false;
  (levelActionButton.hidden ? restartButton : levelActionButton).focus();
}

function startNextLevel() {
  const nextLevelIndex = currentLevelIndex + 1;
  if (nextLevelIndex >= levels.length || nextLevelIndex > unlockedLevelIndex) return;

  currentLevelIndex = nextLevelIndex;
  requiredParts = levels[currentLevelIndex].partIds.length;
  restartGame();
  showGameMessage(`Level ${currentLevelIndex + 1} started. ${levels[currentLevelIndex].title}.`, 'info', 3);
  restartLevelButton.focus();
}

function restartGame() {
  platforms = platformLayouts[currentLevelIndex];
  keys.clear();
  assemblyRequested = false;
  collectedParts = 0;
  assembledParts = 0;
  levelComplete = false;
  messageTimeRemaining = 0;
  collectionEffects.length = 0;
  gameMessage.hidden = true;
  hintButton.disabled = false;
  hintText.textContent = 'Get an optional clue about your next missing part or the assembly bench.';
  completionOverlay.hidden = true;

  for (const platform of platforms) {
    if (!platform.drift) continue;
    platform.x = platform.drift.minX;
    platform.previousX = platform.drift.minX;
    platform.drift.progress = 0;
    platform.drift.direction = 1;
    platform.drift.pauseRemaining = 0;
  }

  for (const part of parts) {
    part.collected = false;
    const platform = getPartPlatform(part);
    part.x = platform.x + part.offsets[currentLevelIndex];
    part.y = platform.y - part.height + 2;
  }

  player.x = 74;
  player.y = 422;
  player.velocityX = 0;
  player.velocityY = 0;
  player.grounded = false;
  player.groundedPlatform = null;
  player.facing = 1;
  player.jumpBuffer = 0;
  player.coyoteTime = 0;
  player.walkPhase = 0;
  player.walkAmount = 0;
  player.landingImpact = 0;
  player.landingTimer = landingAnimationDuration;

  dimension = 'orange';
  dimensionTransition = null;
  dimensionReadout.dataset.dimension = dimension;
  dimensionName.textContent = dimension.toUpperCase();
  levelNumber.textContent = `LEVEL ${currentLevelIndex + 1}`;
  frameStampLabel.textContent = `FIELD TEST 0${currentLevelIndex + 1}`;
  frameStampScene.textContent = levels[currentLevelIndex].sceneName;
  objectiveTitle.textContent = levels[currentLevelIndex].title;
  objectiveDescription.textContent = levels[currentLevelIndex].description;
  restartLevelButton.textContent = `RESTART LEVEL ${currentLevelIndex + 1}`;
  updatePartsHud();
}

function overlapsPlatformHorizontally(playerX, platform) {
  return playerX + player.width > platform.x && playerX < platform.x + platform.width;
}

function approach(value, target, amount) {
  if (value < target) return Math.min(value + amount, target);
  return Math.max(value - amount, target);
}

function drawBackground(palette) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyGlow);
  sky.addColorStop(0.55, palette.skyShade);
  sky.addColorStop(1, palette.sky);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.fillStyle = palette.glow;
  context.beginPath();
  context.arc(770, 108, 126, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = palette.skyGlow;
  context.beginPath();
  context.arc(770, 108, 42, 0, Math.PI * 2);
  context.fill();

  if (currentLevelIndex === 0) {
    drawCloud(125, 153, 0.75, palette);
    drawCloud(826, 205, 0.62, palette);
    drawFloatingIsland(86, 334, 0.86, palette);
    drawFloatingIsland(718, 319, 1.12, palette);
  } else {
    drawCloud(190, 132, 0.62, palette);
    drawCloud(800, 151, 0.82, palette);
    drawFloatingIsland(156, 354, 0.76, palette);
    drawFloatingIsland(825, 338, 0.92, palette);
  }

  context.fillStyle = palette.far;
  context.beginPath();
  if (currentLevelIndex === 0) {
    context.moveTo(0, 342);
    context.lineTo(105, 276);
    context.lineTo(198, 319);
    context.lineTo(326, 247);
    context.lineTo(435, 314);
    context.lineTo(555, 260);
    context.lineTo(684, 321);
    context.lineTo(822, 250);
    context.lineTo(960, 300);
  } else {
    context.moveTo(0, 350);
    context.lineTo(120, 294);
    context.lineTo(245, 330);
    context.lineTo(365, 270);
    context.lineTo(490, 318);
    context.lineTo(610, 278);
    context.lineTo(748, 326);
    context.lineTo(866, 268);
    context.lineTo(960, 306);
  }
  context.lineTo(960, 472);
  context.lineTo(0, 472);
  context.closePath();
  context.fill();

  drawInteriorWall(palette);
  if (currentLevelIndex === 0) {
    drawWindow(584, 48, palette);
    drawPipework(palette);
    drawWorkshopDetails(palette);
    drawSkydockSign(palette);
  } else {
    drawWindow(72, 48, palette);
    drawPipework(palette);
    drawPhaseEngineWorkshop(palette);
  }
}

function drawCloud(x, y, scale, palette) {
  context.fillStyle = palette.cloud;
  context.globalAlpha = 0.58;
  context.beginPath();
  context.ellipse(x, y, 44 * scale, 10 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x - 20 * scale, y - 4 * scale, 19 * scale, 13 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 7 * scale, y - 9 * scale, 24 * scale, 19 * scale, 0, 0, Math.PI * 2);
  context.ellipse(x + 29 * scale, y - 3 * scale, 18 * scale, 12 * scale, 0, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}

function drawFloatingIsland(x, y, scale, palette) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);

  context.fillStyle = palette.island;
  context.beginPath();
  context.moveTo(-78, 0);
  context.lineTo(-54, -13);
  context.lineTo(-20, -17);
  context.lineTo(4, -10);
  context.lineTo(30, -15);
  context.lineTo(73, -2);
  context.lineTo(48, 15);
  context.lineTo(27, 21);
  context.lineTo(16, 43);
  context.lineTo(0, 27);
  context.lineTo(-16, 47);
  context.lineTo(-30, 20);
  context.lineTo(-58, 15);
  context.closePath();
  context.fill();

  context.fillStyle = palette.islandTop;
  context.beginPath();
  context.moveTo(-78, 0);
  context.lineTo(-54, -13);
  context.lineTo(-20, -17);
  context.lineTo(4, -10);
  context.lineTo(30, -15);
  context.lineTo(73, -2);
  context.lineTo(51, 5);
  context.lineTo(20, 2);
  context.lineTo(-12, 7);
  context.lineTo(-44, 4);
  context.closePath();
  context.fill();

  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-38, 18);
  context.lineTo(-29, 36);
  context.moveTo(35, 14);
  context.lineTo(27, 33);
  context.stroke();
  context.restore();
}

function drawInteriorWall(palette) {
  const wall = context.createLinearGradient(0, 0, 0, 190);
  wall.addColorStop(0, palette.wallLight);
  wall.addColorStop(1, palette.wall);
  context.fillStyle = wall;
  context.fillRect(0, 0, width, 190);

  context.fillStyle = 'rgba(41, 54, 51, 0.12)';
  context.fillRect(0, 22, width, 4);
  context.fillRect(0, 168, width, 3);

  for (let x = 42; x < width; x += 116) {
    context.fillStyle = 'rgba(57, 63, 53, 0.1)';
    context.fillRect(x, 30, 72, 128);
    context.fillStyle = 'rgba(255, 241, 208, 0.14)';
    context.fillRect(x + 3, 33, 66, 122);
    context.fillStyle = palette.wallShadow;
    context.globalAlpha = 0.42;
    for (const boltY of [38, 151]) {
      context.beginPath();
      context.arc(x + 9, boltY, 2, 0, Math.PI * 2);
      context.arc(x + 62, boltY, 2, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  context.fillStyle = palette.wallShadow;
  context.fillRect(0, 183, width, 8);
  context.fillStyle = palette.metalLight;
  context.fillRect(0, 181, width, 3);
  context.fillStyle = palette.accent;
  context.fillRect(0, 191, width, 5);

  context.fillStyle = palette.metal;
  context.fillRect(0, 190, 18, 282);
  context.fillRect(width - 18, 190, 18, 282);
  context.fillStyle = palette.metalLight;
  context.fillRect(18, 190, 4, 282);
  context.fillRect(width - 22, 190, 4, 282);

  for (const x of [7, width - 11]) {
    context.fillStyle = palette.accentLight;
    for (let y = 206; y < 466; y += 42) {
      context.fillRect(x, y, 4, 18);
    }
  }
}

function drawWindow(x, y, palette) {
  context.fillStyle = palette.wallShadow;
  context.fillRect(x - 10, y - 10, 184, 120);
  context.fillStyle = palette.metal;
  context.fillRect(x - 5, y - 5, 174, 110);

  context.save();
  context.beginPath();
  context.rect(x + 3, y + 3, 158, 94);
  context.clip();
  const windowSky = context.createLinearGradient(x, y, x, y + 100);
  windowSky.addColorStop(0, palette.skyGlow);
  windowSky.addColorStop(1, palette.sky);
  context.fillStyle = windowSky;
  context.fillRect(x, y, 164, 100);
  drawCloud(x + 119, y + 42, 0.38, palette);
  drawFloatingIsland(x + 50, y + 76, 0.35, palette);
  context.fillStyle = 'rgba(255, 250, 224, 0.26)';
  context.beginPath();
  context.moveTo(x + 8, y + 3);
  context.lineTo(x + 45, y + 3);
  context.lineTo(x + 106, y + 97);
  context.lineTo(x + 71, y + 97);
  context.closePath();
  context.fill();
  context.restore();

  context.strokeStyle = palette.wallLine;
  context.lineWidth = 5;
  context.strokeRect(x, y, 164, 100);
  context.beginPath();
  context.moveTo(x + 82, y);
  context.lineTo(x + 82, y + 100);
  context.moveTo(x, y + 50);
  context.lineTo(x + 164, y + 50);
  context.stroke();

  context.fillStyle = palette.accentLight;
  for (const [boltX, boltY] of [[x - 3, y - 3], [x + 163, y - 3], [x - 3, y + 97], [x + 163, y + 97]]) {
    context.beginPath();
    context.arc(boltX, boltY, 2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawPipework(palette) {
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 18;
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

  context.strokeStyle = palette.metal;
  context.lineWidth = 11;
  context.stroke();
  context.strokeStyle = palette.metalLight;
  context.lineWidth = 2;
  context.stroke();
  context.lineCap = 'butt';

  context.fillStyle = palette.accent;
  context.fillRect(18, 71, 20, 10);
  context.fillRect(335, 49, 16, 10);
  context.fillStyle = palette.accentLight;
  context.fillRect(21, 73, 5, 6);
  context.fillRect(339, 51, 5, 6);

  context.fillStyle = palette.wallShadow;
  context.fillRect(400, 66, 42, 26);
  context.fillStyle = palette.metalLight;
  context.fillRect(405, 70, 32, 18);
  context.strokeStyle = palette.metal;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(421, 79, 7, Math.PI, Math.PI * 1.78);
  context.stroke();
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(421, 79, 2, 0, Math.PI * 2);
  context.fill();
}

function drawWorkshopDetails(palette) {
  context.fillStyle = 'rgba(36, 47, 42, 0.25)';
  context.fillRect(64, 224, 142, 92);
  context.fillStyle = palette.wallShadow;
  context.fillRect(68, 218, 138, 92);
  context.fillStyle = '#cfb588';
  context.fillRect(74, 224, 126, 80);
  context.fillStyle = palette.accent;
  context.fillRect(74, 224, 126, 7);
  context.fillStyle = palette.wallShadow;
  for (let x = 84; x < 196; x += 18) {
    for (let y = 244; y < 294; y += 16) {
      context.beginPath();
      context.arc(x, y, 2, 0, Math.PI * 2);
      context.fill();
    }
  }

  context.strokeStyle = '#52605a';
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(105, 249);
  context.lineTo(105, 280);
  context.lineTo(118, 280);
  context.lineTo(118, 257);
  context.moveTo(144, 246);
  context.lineTo(144, 269);
  context.lineTo(157, 269);
  context.stroke();
  context.fillStyle = palette.accentLight;
  context.fillRect(127, 249, 7, 32);
  context.fillRect(167, 257, 12, 6);
  context.fillStyle = palette.wallShadow;
  context.fillRect(91, 299, 4, 18);
  context.fillRect(177, 299, 4, 18);

  drawGear(289, 270, 27, palette);

  context.fillStyle = palette.wallShadow;
  context.fillRect(839, 210, 77, 48);
  context.fillStyle = palette.metal;
  context.fillRect(844, 215, 67, 38);
  context.fillStyle = '#d6c499';
  context.fillRect(850, 221, 55, 25);
  context.fillStyle = palette.accent;
  context.fillRect(850, 221, 55, 4);
  context.beginPath();
  context.arc(865, 235, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.metal;
  context.beginPath();
  context.arc(865, 235, 3, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.wallShadow;
  context.fillRect(881, 228, 17, 4);
  context.fillRect(881, 237, 17, 4);

  context.fillStyle = palette.wallShadow;
  context.fillRect(475, 0, 10, 28);
  context.fillStyle = palette.metal;
  context.fillRect(466, 26, 28, 7);
  context.fillStyle = palette.accentLight;
  context.beginPath();
  context.arc(480, 34, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(480, 34, 4, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(480, 42);
  context.lineTo(480, 60);
  context.quadraticCurveTo(480, 71, 490, 71);
  context.stroke();

  context.fillStyle = '#816244';
  context.fillRect(220, 331, 60, 39);
  context.fillRect(226, 322, 48, 9);
  context.strokeStyle = '#554637';
  context.lineWidth = 3;
  context.strokeRect(220, 331, 60, 39);
  context.fillStyle = '#ba8b52';
  context.fillRect(230, 340, 17, 10);
  context.fillRect(252, 340, 19, 10);
  context.fillStyle = '#d2ab6e';
  context.fillRect(232, 342, 13, 2);
  context.fillRect(254, 342, 15, 2);

  context.fillStyle = palette.metal;
  context.fillRect(860, 330, 24, 42);
  context.fillStyle = palette.accentLight;
  context.fillRect(855, 324, 34, 9);
  context.fillStyle = palette.wallShadow;
  context.fillRect(864, 370, 5, 12);
  context.fillRect(876, 370, 5, 12);
  context.fillStyle = palette.metalLight;
  context.fillRect(864, 338, 16, 3);
  context.fillRect(864, 346, 16, 3);
}

function drawSkydockSign(palette) {
  context.save();
  context.fillStyle = 'rgba(36, 47, 42, 0.3)';
  context.fillRect(336, 211, 176, 54);
  context.fillStyle = palette.wallShadow;
  context.fillRect(341, 205, 166, 52);
  context.fillStyle = palette.metal;
  context.fillRect(347, 211, 154, 40);
  context.fillStyle = palette.wallLight;
  context.fillRect(353, 217, 142, 28);
  context.fillStyle = palette.accent;
  context.fillRect(353, 217, 142, 5);
  context.fillStyle = palette.wallShadow;
  context.font = 'bold 12px monospace';
  context.textAlign = 'center';
  context.fillText('SKYDOCK', 424, 237);
  context.fillStyle = palette.accentLight;
  for (const lightX of [361, 487]) {
    context.beginPath();
    context.arc(lightX, 231, 2, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawPhaseEngineWorkshop(palette) {
  const coreX = 480;
  const coreY = 294;

  context.save();
  context.fillStyle = 'rgba(24, 39, 42, 0.4)';
  context.fillRect(352, 201, 256, 200);
  context.fillStyle = palette.wallShadow;
  context.fillRect(359, 207, 242, 188);
  context.fillStyle = palette.wall;
  context.fillRect(368, 216, 224, 170);
  context.strokeStyle = palette.metal;
  context.lineWidth = 5;
  context.strokeRect(377, 225, 206, 152);

  const engineGlow = context.createRadialGradient(coreX, coreY, 8, coreX, coreY, 112);
  engineGlow.addColorStop(0, palette.glow);
  engineGlow.addColorStop(1, 'rgba(28, 47, 48, 0)');
  context.fillStyle = engineGlow;
  context.beginPath();
  context.arc(coreX, coreY, 112, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = palette.metal;
  context.lineWidth = 16;
  context.beginPath();
  context.arc(coreX, coreY, 74, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = palette.accent;
  context.lineWidth = 5;
  context.beginPath();
  context.arc(coreX, coreY, 62, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = palette.accentLight;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(coreX, coreY, 48, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = palette.wallShadow;
  context.beginPath();
  context.arc(coreX, coreY, 34, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.metalLight;
  context.beginPath();
  context.arc(coreX, coreY, 23, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(coreX, coreY, 9, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = palette.wallShadow;
  context.fillRect(271, 275, 62, 73);
  context.fillRect(627, 275, 62, 73);
  context.fillStyle = palette.metal;
  context.fillRect(277, 281, 50, 61);
  context.fillRect(633, 281, 50, 61);
  context.fillStyle = palette.accent;
  context.fillRect(284, 292, 36, 5);
  context.fillRect(640, 292, 36, 5);
  context.fillStyle = palette.accentLight;
  for (const lightY of [307, 319, 331]) {
    context.fillRect(286, lightY, 8, 4);
    context.fillRect(666, lightY, 8, 4);
  }

  context.strokeStyle = palette.metalLight;
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(404, 216);
  context.lineTo(404, 198);
  context.lineTo(556, 198);
  context.lineTo(556, 216);
  context.moveTo(394, 370);
  context.lineTo(394, 390);
  context.lineTo(566, 390);
  context.lineTo(566, 370);
  context.stroke();

  context.fillStyle = palette.metalLight;
  context.font = 'bold 9px monospace';
  context.textAlign = 'center';
  context.fillText('PHASE ENGINE / CORE 02', coreX, 238);
  context.restore();
}

function drawGear(x, y, radius, palette) {
  context.save();
  context.translate(x, y);
  context.fillStyle = palette.metal;
  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 4;
  context.beginPath();
  for (let point = 0; point < 24; point += 1) {
    const angle = (point / 24) * Math.PI * 2;
    const pointRadius = point % 2 === 0 ? radius : radius * 0.78;
    const pointX = Math.cos(angle) * pointRadius;
    const pointY = Math.sin(angle) * pointRadius;
    if (point === 0) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = palette.accentLight;
  context.beginPath();
  context.arc(0, 0, radius * 0.44, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = palette.wallShadow;
  context.beginPath();
  context.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawDimensionObjects(palette, activeDimension) {
  const leftDeviceX = currentLevelIndex === 0 ? 520 : 176;
  const rightDeviceX = currentLevelIndex === 0 ? 916 : 784;
  if (activeDimension === 'orange') {
    drawAmberLantern(leftDeviceX, 126, palette);
    drawSteamValve(rightDeviceX, 132, palette);
    return;
  }

  drawResonanceCrystal(leftDeviceX, 126, palette);
  drawPhaseCoil(rightDeviceX, 132, palette);
}

function drawCollectibles(palette, activeDimension) {
  for (const part of parts) {
    if (!levels[currentLevelIndex].partIds.includes(part.id) || part.collected || part.dimension !== activeDimension) continue;

    const centerX = part.x + part.width / 2;
    const centerY = part.y + part.height / 2;
    context.save();
    context.shadowColor = palette.accentLight;
    context.shadowBlur = 12;
    context.fillStyle = palette.accent;
    context.beginPath();
    context.arc(centerX, centerY, 12, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = palette.accentLight;
    context.beginPath();
    context.moveTo(centerX, centerY - 8);
    context.lineTo(centerX + 7, centerY);
    context.lineTo(centerX, centerY + 8);
    context.lineTo(centerX - 7, centerY);
    context.closePath();
    context.fill();
    context.fillStyle = palette.wallShadow;
    context.fillRect(centerX - 1, centerY - 4, 2, 8);
    context.restore();
  }
}

function drawAssemblyStation(palette) {
  const stationX = 840;
  const stationY = 414;

  context.save();
  context.fillStyle = 'rgba(25, 38, 37, 0.28)';
  context.fillRect(stationX - 5, stationY + 6, 105, 52);
  context.fillStyle = palette.wallShadow;
  context.fillRect(stationX, stationY, 96, 58);
  context.fillStyle = palette.metal;
  context.fillRect(stationX + 5, stationY + 5, 86, 48);
  context.fillStyle = palette.wallShadow;
  context.fillRect(stationX + 12, stationY + 14, 72, 32);
  context.fillStyle = palette.floor;
  context.fillRect(stationX + 16, stationY + 18, 64, 24);

  context.fillStyle = palette.accentLight;
  context.font = '7px monospace';
  context.textAlign = 'center';
  context.fillText('ASSEMBLY', stationX + 48, stationY + 12);

  for (let index = 0; index < requiredParts; index += 1) {
    const lightX = stationX + 22 + index * 16;
    context.fillStyle = index < assembledParts ? palette.accentLight : palette.wallShadow;
    context.beginPath();
    context.arc(lightX, stationY + 30, 4, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = palette.metalLight;
  context.fillRect(stationX + 27, stationY + 38, 42, 3);
  context.fillStyle = palette.accent;
  context.fillRect(stationX + 30, stationY + 45, 36, 4);
  context.restore();
}

function drawAmberLantern(x, y, palette) {
  context.save();

  const glow = context.createRadialGradient(x, y, 2, x, y, 42);
  glow.addColorStop(0, 'rgba(255, 190, 92, 0.4)');
  glow.addColorStop(1, 'rgba(255, 190, 92, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, 42, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x, 0);
  context.lineTo(x, y - 15);
  context.stroke();

  context.fillStyle = palette.metal;
  context.fillRect(x - 15, y - 12, 30, 7);
  context.fillRect(x - 11, y + 22, 22, 6);
  context.fillStyle = palette.accent;
  context.fillRect(x - 12, y - 5, 24, 27);
  context.fillStyle = '#ffe0a0';
  context.fillRect(x - 6, y - 2, 12, 20);
  context.fillStyle = palette.accentLight;
  context.beginPath();
  context.arc(x, y + 8, 4, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#ffd478';
  for (const [moteX, moteY, radius] of [[x - 25, y + 7, 2], [x + 23, y - 10, 2], [x + 16, y + 31, 1.5]]) {
    context.beginPath();
    context.arc(moteX, moteY, radius, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawSteamValve(x, y, palette) {
  context.save();
  context.strokeStyle = palette.wallShadow;
  context.lineWidth = 9;
  context.beginPath();
  context.moveTo(x, y - 42);
  context.lineTo(x, y - 8);
  context.lineTo(x - 14, y - 8);
  context.stroke();
  context.strokeStyle = palette.metalLight;
  context.lineWidth = 3;
  context.stroke();

  context.fillStyle = palette.metal;
  context.beginPath();
  context.arc(x - 14, y - 8, 13, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = palette.accentLight;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(x - 14, y - 8, 8, 0, Math.PI * 2);
  context.moveTo(x - 14, y - 19);
  context.lineTo(x - 14, y + 3);
  context.moveTo(x - 25, y - 8);
  context.lineTo(x - 3, y - 8);
  context.stroke();

  context.fillStyle = palette.accent;
  context.fillRect(x - 4, y - 34, 20, 7);
  context.fillStyle = palette.accentLight;
  context.fillRect(x + 2, y - 32, 7, 3);
  context.restore();
}

function drawResonanceCrystal(x, y, palette) {
  context.save();

  const glow = context.createRadialGradient(x, y, 2, x, y, 46);
  glow.addColorStop(0, 'rgba(117, 222, 243, 0.42)');
  glow.addColorStop(1, 'rgba(117, 222, 243, 0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(x, y, 46, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = palette.metal;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x, 0);
  context.lineTo(x, y - 17);
  context.stroke();
  context.fillStyle = palette.metalLight;
  context.fillRect(x - 14, y - 17, 28, 5);

  context.fillStyle = '#73d9eb';
  context.beginPath();
  context.moveTo(x, y - 12);
  context.lineTo(x + 13, y + 1);
  context.lineTo(x + 9, y + 22);
  context.lineTo(x, y + 30);
  context.lineTo(x - 10, y + 20);
  context.lineTo(x - 13, y + 2);
  context.closePath();
  context.fill();
  context.fillStyle = '#d7fff1';
  context.beginPath();
  context.moveTo(x, y - 8);
  context.lineTo(x + 3, y + 3);
  context.lineTo(x + 1, y + 23);
  context.lineTo(x - 6, y + 4);
  context.closePath();
  context.fill();

  context.fillStyle = '#c9fbef';
  for (const [moteX, moteY, radius] of [[x - 25, y + 6, 2], [x + 23, y - 11, 2], [x + 17, y + 32, 1.5]]) {
    context.beginPath();
    context.arc(moteX, moteY, radius, 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawPhaseCoil(x, y, palette) {
  context.save();
  context.fillStyle = palette.wallShadow;
  context.fillRect(x - 6, y - 42, 12, 54);
  context.fillStyle = palette.metalLight;
  context.fillRect(x - 14, y - 39, 28, 6);
  context.fillRect(x - 14, y + 8, 28, 6);
  context.strokeStyle = '#77d4e5';
  context.lineWidth = 4;
  context.beginPath();
  context.ellipse(x, y - 15, 23, 12, 0, 0, Math.PI * 2);
  context.ellipse(x, y - 15, 14, 7, 0, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#c9fbef';
  context.beginPath();
  context.arc(x, y - 15, 5, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = palette.accentLight;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x - 20, y + 19);
  context.lineTo(x - 12, y + 24);
  context.lineTo(x - 4, y + 19);
  context.lineTo(x + 4, y + 24);
  context.lineTo(x + 12, y + 19);
  context.lineTo(x + 20, y + 24);
  context.stroke();
  context.restore();
}

function drawPlatforms(palette, activeDimension) {
  for (const platform of platforms) {
    const isMetal = platform.kind === 'metal';
    const isActive = platform.dimension === null || platform.dimension === activeDimension;
    const platformPalette = platform.dimension === null ? palette : palettes[platform.dimension];
    context.save();
    context.globalAlpha = isActive ? 1 : 0.28;
    if (platform.drift) {
      const trackY = platform.y + platform.height + 15;
      const trackStart = platform.drift.minX + platform.width / 2;
      const trackEnd = platform.drift.maxX + platform.width / 2;
      context.save();
      context.globalAlpha = isActive ? 0.3 : 0.1;
      context.strokeStyle = platformPalette.accentLight;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(trackStart, trackY);
      context.lineTo(trackEnd, trackY);
      context.stroke();
      context.fillStyle = platformPalette.accentLight;
      for (const endpoint of [trackStart, trackEnd]) {
        context.beginPath();
        context.arc(endpoint, trackY, 3, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }

    context.fillStyle = 'rgba(32, 39, 36, 0.24)';
    context.fillRect(platform.x + 5, platform.y + platform.height, platform.width - 1, 9);
    context.fillStyle = isMetal ? platformPalette.metal : platformPalette.platform;
    context.fillRect(platform.x, platform.y, platform.width, platform.height);
    context.fillStyle = isMetal ? platformPalette.metalLight : platformPalette.platformTop;
    context.fillRect(platform.x, platform.y, platform.width, 7);
    context.fillStyle = platform.dimension === null ? palette.accent : platformPalette.accent;
    context.fillRect(platform.x, platform.y, platform.width, 3);

    if (platform.kind === 'floor') {
      context.fillStyle = platformPalette.floor;
      context.fillRect(platform.x, platform.y + 7, platform.width, platform.height - 7);
      context.fillStyle = 'rgba(30, 39, 36, 0.22)';
      for (let x = 0; x < width; x += 64) {
        context.fillRect(x, platform.y + 26, 42, 3);
        context.fillRect(x + 16, platform.y + 47, 26, 2);
      }
      context.fillStyle = platformPalette.metal;
      context.fillRect(0, platform.y + 7, width, 5);
      context.fillStyle = platformPalette.accent;
      for (let x = 4; x < width; x += 34) {
        context.fillRect(x, platform.y + 13, 18, 4);
      }
    } else {
      if (isMetal) {
        context.fillStyle = 'rgba(231, 240, 218, 0.2)';
        for (let x = platform.x + 18; x < platform.x + platform.width - 6; x += 28) {
          context.fillRect(x, platform.y + 10, 2, 7);
        }
        context.fillStyle = platformPalette.wallShadow;
        for (const boltX of [platform.x + 9, platform.x + platform.width - 13]) {
          context.beginPath();
          context.arc(boltX, platform.y + 14, 2, 0, Math.PI * 2);
          context.fill();
        }
      } else {
        context.fillStyle = 'rgba(54, 38, 29, 0.28)';
        context.fillRect(platform.x + 4, platform.y + 11, platform.width - 8, 2);
        for (let x = platform.x + 34; x < platform.x + platform.width - 8; x += 42) {
          context.fillRect(x, platform.y + 2, 2, 4);
        }
      }

      context.fillStyle = platformPalette.metal;
      context.fillRect(platform.x + 12, platform.y + platform.height, 7, 12);
      context.fillRect(platform.x + platform.width - 19, platform.y + platform.height, 7, 12);
      context.fillStyle = platformPalette.metalLight;
      context.fillRect(platform.x + 13, platform.y + platform.height, 2, 12);
      context.fillRect(platform.x + platform.width - 18, platform.y + platform.height, 2, 12);
    }

    if (platform.drift) {
      const markerX = platform.x + platform.width / 2;
      context.strokeStyle = platformPalette.accentLight;
      context.lineWidth = 2;
      context.beginPath();
      if (platform.drift.direction > 0) {
        context.moveTo(markerX - 5, platform.y + 13);
        context.lineTo(markerX, platform.y + 10);
        context.lineTo(markerX - 5, platform.y + 7);
      } else {
        context.moveTo(markerX + 5, platform.y + 13);
        context.lineTo(markerX, platform.y + 10);
        context.lineTo(markerX + 5, platform.y + 7);
      }
      context.stroke();
    }

    context.restore();
  }
}

function drawPlayer(palette, time) {
  const walkAmount = player.grounded ? player.walkAmount : 0;
  const walkWave = Math.sin(player.walkPhase);
  const riseAmount = player.grounded ? 0 : Math.max(0, Math.min(1, -player.velocityY / jumpSpeed));
  const fallAmount = player.grounded ? 0 : Math.max(0, Math.min(1, player.velocityY / maximumFallSpeed));
  const landingProgress = Math.min(player.landingTimer / landingAnimationDuration, 1);
  const landingSquash = player.landingImpact * Math.sin(landingProgress * Math.PI);
  const walkBob = Math.abs(Math.sin(player.walkPhase * 2)) * 1.6 * walkAmount;
  const idleBob = Math.sin(time / 460) * 0.55 * (player.grounded ? 1 - walkAmount : 0);
  const x = Math.round(player.x);
  const y = Math.round(player.y + walkBob + idleBob - riseAmount * 1.5 + fallAmount);
  const centerX = x + player.width / 2;
  const airborne = player.grounded ? 0 : 1;
  const shadowScale = 1 - airborne * (0.16 + riseAmount * 0.08 + fallAmount * 0.12);

  context.save();
  context.fillStyle = 'rgba(39, 48, 43, 0.22)';
  context.globalAlpha = 1 - airborne * 0.28;
  context.beginPath();
  context.ellipse(
    centerX,
    player.y + player.height + 3,
    18 * shadowScale,
    5 * shadowScale,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();
  context.restore();

  if (player.landingImpact > 0) {
    context.save();
    context.globalAlpha = player.landingImpact * (1 - landingProgress) * 0.42;
    context.strokeStyle = palette.accentLight;
    context.lineWidth = 1.5;
    context.beginPath();
    context.ellipse(centerX, player.y + player.height + 2, 12 + landingProgress * 18, 2 + landingProgress * 2, 0, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  const horizontalSquash = 1 + landingSquash * 0.1 - riseAmount * 0.025;
  const verticalStretch = 1 - landingSquash * 0.14 + riseAmount * 0.07 + fallAmount * 0.025;
  context.save();
  context.translate(centerX, y + player.height);
  context.scale(horizontalSquash, verticalStretch);
  context.translate(-centerX, -(y + player.height));

  const leftSwing = Math.round(walkWave * 4 * walkAmount);
  const rightSwing = -leftSwing;
  const leftLift = Math.round(Math.max(0, walkWave) * 3 * walkAmount);
  const rightLift = Math.round(Math.max(0, -walkWave) * 3 * walkAmount);
  const tuckedLegs = Math.round(riseAmount * 4);
  const extendedLegs = Math.round(fallAmount * 2);
  const torsoLean = Math.round(Math.sign(player.velocityX) * (walkAmount * 1.5 + airborne * 0.8));
  const armSwing = Math.round(Math.sin(player.walkPhase + Math.PI) * 3.5 * walkAmount);
  const armLift = Math.round(riseAmount * 8 - fallAmount);
  const armSpread = Math.round((riseAmount + fallAmount) * 1.5);

  context.fillStyle = '#344341';
  context.fillRect(x + 5 + leftSwing, y + 36 - tuckedLegs + extendedLegs - leftLift, 8, 13);
  context.fillRect(x + 18 + rightSwing, y + 36 - tuckedLegs + extendedLegs - rightLift, 8, 13);
  context.fillStyle = '#283b3c';
  context.fillRect(x + 3 + leftSwing, y + 46 - tuckedLegs + extendedLegs - leftLift, 11, 4);
  context.fillRect(x + 17 + rightSwing, y + 46 - tuckedLegs + extendedLegs - rightLift, 11, 4);

  context.fillStyle = palette.player;
  context.fillRect(x + 3 + torsoLean, y + 16, 24, 23);
  context.fillStyle = '#d6a86e';
  context.fillRect(x - 1 - armSpread + armSwing, y + 21 - armLift + armSwing, 5, 12);
  context.fillRect(x + 26 + armSpread - armSwing, y + 21 - armLift - armSwing, 5, 12);
  context.fillStyle = '#f0d7aa';
  context.fillRect(x + 4 + torsoLean, y + 21, 22, 3);
  context.fillStyle = '#384b49';
  context.fillRect(x + torsoLean + (player.facing > 0 ? 9 : 18), y + 28, 5, 4);
  context.fillStyle = '#d6a86e';
  context.fillRect(x + 5 + torsoLean, y + 2, 20, 16);
  context.fillStyle = '#42524c';
  context.fillRect(x + 3 + torsoLean, y, 24, 6);
  context.fillRect(x + 1 + torsoLean, y + 5, 7, 4);
  context.fillStyle = '#f1ead3';
  context.fillRect(x + torsoLean + (player.facing > 0 ? 17 : 9), y + 8, 4, 4);
  context.restore();
}

function drawCollectionEffects(activeDimension) {
  for (const effect of collectionEffects) {
    if (effect.dimension !== activeDimension) continue;

    const progress = effect.age / effect.duration;
    const radius = 10 + progress * 42;
    context.save();
    context.globalAlpha = 1 - progress;
    context.strokeStyle = palettes[activeDimension].accentLight;
    context.lineWidth = 4 - progress * 3;
    context.shadowColor = palettes[activeDimension].accentLight;
    context.shadowBlur = 20 * (1 - progress);
    context.fillStyle = palettes[activeDimension].accentLight;
    context.beginPath();
    context.arc(effect.x, effect.y, 13 * (1 - progress), 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1 - progress;
    context.beginPath();
    context.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    context.stroke();

    context.shadowBlur = 0;
    context.fillStyle = palettes[activeDimension].accentLight;
    for (let spark = 0; spark < 8; spark += 1) {
      const angle = (spark / 8) * Math.PI * 2;
      const sparkRadius = radius * 0.62;
      const sparkX = effect.x + Math.cos(angle) * sparkRadius;
      const sparkY = effect.y + Math.sin(angle) * sparkRadius;
      context.strokeStyle = palettes[activeDimension].accentLight;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(effect.x + Math.cos(angle) * radius * 0.34, effect.y + Math.sin(angle) * radius * 0.34);
      context.lineTo(sparkX, sparkY);
      context.stroke();
      context.beginPath();
      context.arc(sparkX, sparkY, 3 * (1 - progress), 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
}

function renderRoom(activeDimension) {
  const mainContext = context;
  context = roomContexts[activeDimension];

  try {
    const palette = palettes[activeDimension];
    context.clearRect(0, 0, width, height);
    drawBackground(palette);
    drawDimensionObjects(palette, activeDimension);
    drawPlatforms(palette, activeDimension);
    drawCollectibles(palette, activeDimension);
    drawCollectionEffects(activeDimension);
    drawAssemblyStation(palette);
  } finally {
    context = mainContext;
  }
}

function drawTransitionEffect(progress, activeDimension) {
  const palette = palettes[activeDimension];
  const centerX = player.x + player.width / 2;
  const centerY = player.y + player.height / 2;

  context.save();
  context.globalCompositeOperation = 'screen';
  context.globalAlpha = (1 - progress) * 0.58;
  context.fillStyle = palette.glow;
  context.fillRect(0, 0, width, height);
  context.globalAlpha = (1 - progress) * 0.9;
  context.strokeStyle = palette.accentLight;
  context.lineWidth = 5 - progress * 3;
  context.shadowColor = palette.accentLight;
  context.shadowBlur = 24 * (1 - progress);
  context.beginPath();
  context.arc(centerX, centerY, 20 + progress * 76, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

function draw(time) {
  if (dimensionTransition) {
    const elapsed = time - dimensionTransition.startedAt;
    const linearProgress = Math.min(elapsed / dimensionTransition.duration, 1);
    const progress = linearProgress * linearProgress * (3 - 2 * linearProgress);
    const { from, to } = dimensionTransition;

    renderRoom(from);
    renderRoom(to);
    context.clearRect(0, 0, width, height);
    context.drawImage(roomCanvases[from], 0, 0);
    context.globalAlpha = progress;
    context.drawImage(roomCanvases[to], 0, 0);
    context.globalAlpha = 1;
    drawTransitionEffect(progress, to);

    if (linearProgress >= 1) {
      dimensionTransition = null;
    }
  } else {
    renderRoom(dimension);
    context.clearRect(0, 0, width, height);
    context.drawImage(roomCanvases[dimension], 0, 0);
  }

  drawPlayer(palettes[dimension], time);
}

function frame(time) {
  const delta = Math.min((time - previousTime) / 1000 || 0, 0.033);
  previousTime = time;
  if (!levelComplete) updatePlatforms(delta);
  update(delta);
  draw(time);
  requestAnimationFrame(frame);
}

updatePartsHud();
requestAnimationFrame(frame);
