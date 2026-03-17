// ============================================
// TPLG - LE JEU DE TES POTES
// Focus: Noeh - Feux d'artifice en appart
// ============================================

const GAME_DURATION = 10;
const NOEH_SUCCESS_THRESHOLD = 30;

// Position de la cible (fenêtres éclairées du bâtiment à gauche) - en % du canvas
const TARGET_X = 0.15;
const TARGET_Y = 0.38;

// Position de Noeh (sur la route, côté droit) - en % du canvas
const NOEH_X = 0.6;
const NOEH_Y = 0.75;
const NOEH_SCALE = 0.15;

// Offset de la main de Noeh (sa main gauche qui tient la fusée) par rapport au centre du sprite
const HAND_OFFSET_X = -0.4;
const HAND_OFFSET_Y = -0.35;

// === PERSONNAGES ===
const CHARACTERS = [
    {
        id: 'peurrchi', name: 'Peurrchi', action: 'Tractions',
        emoji: '💪', locked: true
    },
    {
        id: 'matu', name: 'Matu', action: 'Sang Royal',
        emoji: '👑', locked: true
    },
    {
        id: 'hiarmon', name: 'Hiarmon', action: 'Détruire la Golf 8R',
        emoji: '🚗', locked: true
    },
    {
        id: 'medar', name: 'Medar', action: 'Fumer',
        emoji: '🚬', locked: true
    },
    {
        id: 'mahefa', name: 'Mahefa', action: 'Couper des cheveux',
        emoji: '✂️', locked: true
    },
    {
        id: 'dams', name: 'Dams', action: 'Tromper sa copine',
        emoji: '🚪', locked: true
    },
    {
        id: 'noeh', name: 'Noeh', action: "Feux d'artifice en appart",
        emoji: '🎆', locked: false
    },
    {
        id: 'murad', name: 'Murad', action: 'Parler avec des 2008',
        emoji: '📱', locked: true
    }
];

const NOEH_COMMENTS = [
    { min: 0, text: "Même pas une étincelle..." },
    { min: 5, text: "Quelques fusées, l'appart tient" },
    { min: 15, text: "Y'a de la fumée partout !" },
    { min: 30, text: "L'APPART EST EN FEU 🔥" },
    { min: 50, text: "NOEH A CRAMÉ TOUT L'IMMEUBLE 🎆🎆🎆" }
];

const NOEH_CINEMATIC = [
    { text: "Noeh, Medar et Toko sont posés tranquilles à la coop...", chars: ['noeh-chill', 'medar', 'toko'] },
    { text: "Noeh : \"Ah tiens, et si j'allumais des feux d'artifice ?\"", chars: ['noeh-chill', 'medar', 'toko'] },
    { text: "À toi de jouer !", chars: ['noeh'] }
];

// === STATE ===
let score = 0;
let timer = GAME_DURATION;
let gameInterval = null;
let gameActive = false;
let canvas, ctx;
let animFrame = null;

// Images
let noehCharImg = null;
let noehBgImg = null;
let noehBgBurntImg = null;
let tokoArreteImg = null;
let introCoopImg = null;
let medarImg = null;
let tokoImg = null;
let noehChillImg = null;
let cinematicCanvas, cinematicCtx;

// Rockets & particles
let rockets = [];
let particles = [];
let flameParticles = [];
let flameActive = false;
let flameAnimFrame = null;

// === SCREENS ===
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// === INIT ===
function init() {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');
    loadAssets();
    buildCharacterGrid();
    buildTitleCharacters();
}

function buildTitleCharacters() {
    const container = document.getElementById('title-characters');
    container.innerHTML = '';

    // Positions dispersées sur l'écran (en %)
    const positions = [
        { left: '2%',  top: '8%' },   // peurrchi - haut gauche
        { left: '70%', top: '5%' },   // matu - haut droite
        { left: '5%',  top: '35%' },  // hiarmon - milieu gauche
        { left: '72%', top: '30%' },  // medar - milieu droite
        { left: '0%',  top: '62%' },  // mahefa - bas gauche
        { left: '68%', top: '58%' },  // dams - bas droite
        { left: '15%', top: '78%' },  // noeh - très bas gauche
        { left: '60%', top: '80%' },  // murad - très bas droite
    ];

    CHARACTERS.forEach((char, i) => {
        const img = document.createElement('img');
        img.src = `assets/characters/${char.id}.png`;
        img.alt = char.name;
        img.className = 'title-char-img';
        img.style.left = positions[i].left;
        img.style.top = positions[i].top;
        container.appendChild(img);
    });
}

function loadAssets() {
    // Character sprite
    noehCharImg = new Image();
    noehCharImg.src = 'assets/characters/noeh.png';

    // Background normal
    noehBgImg = new Image();
    noehBgImg.src = 'assets/backgrounds/appartement-noeh.png';

    // Background burnt
    noehBgBurntImg = new Image();
    noehBgBurntImg.src = 'assets/backgrounds/appartement-noeh-brule.png';

    // Toko qui se fait arrêter
    tokoArreteImg = new Image();
    tokoArreteImg.src = 'assets/characters/toko-arrete.png';

    // Intro images
    introCoopImg = new Image();
    introCoopImg.src = 'assets/backgrounds/intro-coop.png';

    medarImg = new Image();
    medarImg.src = 'assets/characters/medar.png';

    tokoImg = new Image();
    tokoImg.src = 'assets/characters/toko.png';

    noehChillImg = new Image();
    noehChillImg.src = 'assets/characters/noeh-chill.png';

    // Update grid when character image loads
    noehCharImg.onload = () => buildCharacterGrid();
}

function buildCharacterGrid() {
    const grid = document.getElementById('character-grid');
    grid.innerHTML = '';

    CHARACTERS.forEach(char => {
        const card = document.createElement('div');
        card.className = 'char-card' + (char.locked ? ' locked' : '');

        if (!char.locked) {
            card.onclick = () => startCinematic();
        }

        // Tous les persos ont une image maintenant
        const imgHtml = `<img src="assets/characters/${char.id}.png" alt="${char.name}">`;

        card.innerHTML = `
            ${char.locked ? '<div class="char-lock">🔒</div>' : ''}
            <div class="char-card-img">${imgHtml}</div>
            <div class="char-card-name">${char.name}</div>
            ${!char.locked ? `<div class="char-card-action">${char.action}</div>` : ''}
        `;
        grid.appendChild(card);
    });
}

// === CINEMATIC ===
function startCinematic() {
    showScreen('cinematic-screen');
    cinematicCanvas = document.getElementById('cinematic-canvas');
    cinematicCtx = cinematicCanvas.getContext('2d');

    // Resize cinematic canvas
    const scene = document.getElementById('cinematic-scene');
    cinematicCanvas.width = scene.clientWidth;
    cinematicCanvas.height = scene.clientHeight;

    const textEl = document.getElementById('cinematic-text');
    const btn = document.getElementById('btn-cinematic');
    let step = 0;

    drawCinematicScene(step);
    textEl.textContent = NOEH_CINEMATIC[0].text;
    btn.textContent = 'CONTINUER';

    btn.onclick = () => {
        step++;
        if (step < NOEH_CINEMATIC.length) {
            drawCinematicScene(step);
            textEl.textContent = NOEH_CINEMATIC[step].text;
        }
        if (step >= NOEH_CINEMATIC.length) {
            startGame();
        }
    };
}

function drawCinematicScene(step) {
    const w = cinematicCanvas.width;
    const h = cinematicCanvas.height;
    const cCtx = cinematicCtx;

    // Draw coop background
    cCtx.fillStyle = '#111';
    cCtx.fillRect(0, 0, w, h);

    if (introCoopImg && introCoopImg.complete && introCoopImg.naturalWidth > 0) {
        const imgRatio = introCoopImg.naturalWidth / introCoopImg.naturalHeight;
        const canvasRatio = w / h;
        let dw, dh, dx, dy;
        if (canvasRatio > imgRatio) {
            dw = w; dh = w / imgRatio;
            dx = 0; dy = (h - dh) / 2;
        } else {
            dh = h; dw = h * imgRatio;
            dx = (w - dw) / 2; dy = 0;
        }
        cCtx.drawImage(introCoopImg, dx, dy, dw, dh);
    }

    // Draw characters based on the step
    const chars = NOEH_CINEMATIC[step].chars;
    const charImgMap = {
        'noeh': noehCharImg,
        'noeh-chill': noehChillImg,
        'medar': medarImg,
        'toko': tokoImg
    };

    // Positions des persos devant la coop (en bas de l'écran)
    const positions = {
        'noeh':       { x: 0.5,  y: 0.78 },
        'noeh-chill': { x: 0.5,  y: 0.78 },
        'medar':      { x: 0.25, y: 0.78 },
        'toko':       { x: 0.75, y: 0.78 }
    };

    const charScale = 0.22;

    chars.forEach(charId => {
        const img = charImgMap[charId];
        const pos = positions[charId];
        if (img && img.complete && img.naturalWidth > 0 && pos) {
            const cH = h * charScale;
            const cW = cH * (img.naturalWidth / img.naturalHeight);
            const cx = w * pos.x - cW / 2;
            const cy = h * pos.y - cH / 2;
            cCtx.drawImage(img, cx, cy, cW, cH);
        }
    });
}

// === START GAME ===
function startGame() {
    showScreen('game-screen');
    score = 0;
    timer = GAME_DURATION;
    gameActive = true;
    rockets = [];
    particles = [];

    // HUD
    document.getElementById('hud-name').textContent = 'Noeh';
    document.getElementById('hud-score').textContent = '0';
    document.getElementById('hud-timer').textContent = timer;
    document.getElementById('game-instruction').textContent = 'TIRE LE MAX DE FUSÉES !';

    // Button
    const btn = document.getElementById('btn-action');
    btn.textContent = 'TIRE ! 🎆';
    btn.onclick = onFirePress;
    btn.ontouchstart = onFirePress;

    // Canvas
    resizeCanvas();

    // Timer
    gameInterval = setInterval(() => {
        timer--;
        document.getElementById('hud-timer').textContent = timer;
        if (timer <= 0) endGame();
    }, 1000);

    // Render loop
    renderGame();
}

function resizeCanvas() {
    const scene = document.getElementById('game-scene');
    canvas.width = scene.clientWidth;
    canvas.height = scene.clientHeight;
}

// === FIRE BUTTON ===
function onFirePress(e) {
    e.preventDefault();
    if (!gameActive) return;

    score++;
    document.getElementById('hud-score').textContent = score;

    // Spawn a rocket from Noeh's hand towards the target window
    const w = canvas.width;
    const h = canvas.height;
    const charH = h * NOEH_SCALE;
    const charW = charH * (noehCharImg && noehCharImg.naturalWidth ? noehCharImg.naturalWidth / noehCharImg.naturalHeight : 1);
    const handX = w * NOEH_X + charW * HAND_OFFSET_X;
    const handY = h * NOEH_Y + charH * HAND_OFFSET_Y;
    rockets.push({
        x: handX,
        y: handY,
        startX: handX,
        startY: handY,
        targetX: w * TARGET_X + (Math.random() - 0.5) * 20,
        targetY: h * TARGET_Y + (Math.random() - 0.5) * 20,
        progress: 0,
        speed: 0.025 + Math.random() * 0.015,
        trail: [],
        color: ['#ff0040', '#ff8000', '#ffff00', '#00ff80', '#0080ff', '#ff00ff'][Math.floor(Math.random() * 6)]
    });

    showPopScore('+1');
}

// === RENDER GAME ===
function renderGame() {
    if (!gameActive && rockets.length === 0 && particles.length === 0) return;

    const w = canvas.width;
    const h = canvas.height;

    // Background
    drawCoverImage(noehBgImg, '#0a0a2a');

    // Character (Noeh)
    drawNoeh(w, h);

    // Update & draw rockets
    updateRockets(w, h);

    // Update & draw particles
    updateParticles();

    animFrame = requestAnimationFrame(renderGame);
}

function drawCoverImage(img, fallbackColor) {
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, w, h);

    if (img && img.complete && img.naturalWidth > 0) {
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = w / h;
        let dw, dh, dx, dy;
        if (canvasRatio > imgRatio) {
            dw = w; dh = w / imgRatio;
            dx = 0; dy = (h - dh) / 2;
        } else {
            dh = h; dw = h * imgRatio;
            dx = (w - dw) / 2; dy = 0;
        }
        ctx.drawImage(img, dx, dy, dw, dh);
    }
}

function drawNoeh(w, h) {
    if (noehCharImg && noehCharImg.complete && noehCharImg.naturalWidth > 0) {
        const charH = h * NOEH_SCALE;
        const charW = charH * (noehCharImg.naturalWidth / noehCharImg.naturalHeight);
        const cx = w * NOEH_X - charW / 2;
        const cy = h * NOEH_Y - charH / 2;
        ctx.drawImage(noehCharImg, cx, cy, charW, charH);
    } else {
        ctx.font = `${Math.min(w * 0.2, 100)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🎆', w * NOEH_X, h * NOEH_Y);
    }
}

// === ROCKETS ===
function updateRockets(w, h) {
    for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.progress += r.speed;

        // Smooth interpolation towards target using progress as t
        const t = Math.min(r.progress, 1);
        // Slight upward arc
        const arcY = -100 * Math.sin(t * Math.PI);
        r.x = r.startX + (r.targetX - r.startX) * t;
        r.y = r.startY + (r.targetY - r.startY) * t + arcY;

        // Save trail position
        r.trail.push({ x: r.x, y: r.y, life: 1 });
        if (r.trail.length > 15) r.trail.shift();

        // Draw trail
        for (let j = 0; j < r.trail.length; j++) {
            const tp = r.trail[j];
            tp.life -= 0.06;
            if (tp.life <= 0) continue;
            ctx.globalAlpha = tp.life * 0.8;
            ctx.fillStyle = r.color;
            const sz = 3 * tp.life;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, sz, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Draw rocket head
        ctx.fillStyle = '#fff';
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Check if arrived
        if (r.progress >= 1) {
            // Explode!
            spawnExplosion(r.targetX, r.targetY, r.color);
            rockets.splice(i, 1);
        }
    }
}

// === EXPLOSIONS ===
function spawnExplosion(x, y, baseColor) {
    const colors = ['#ff0040', '#ff8000', '#ffff00', '#00ff80', '#0080ff', '#8000ff', '#ff00ff', '#ffffff', baseColor];
    const count = 15 + Math.floor(Math.random() * 10);
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const speed = 1.5 + Math.random() * 4;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.012 + Math.random() * 0.018,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 2 + Math.random() * 4
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.life -= p.decay;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();

        // Glow
        ctx.globalAlpha = p.life * 0.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life * 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

// === POP SCORE ===
function showPopScore(text, color) {
    const scene = document.getElementById('game-scene');
    const pop = document.createElement('div');
    pop.className = 'pop-score';
    pop.textContent = text;
    pop.style.color = color || '#4caf50';
    pop.style.left = (30 + Math.random() * 40) + '%';
    pop.style.top = (30 + Math.random() * 30) + '%';
    scene.appendChild(pop);
    setTimeout(() => pop.remove(), 600);
}

// === END GAME ===
function endGame() {
    gameActive = false;
    clearInterval(gameInterval);
    cancelAnimationFrame(animFrame);

    // Wait a bit for last rockets/particles to finish
    setTimeout(() => {
        if (score >= NOEH_SUCCESS_THRESHOLD) {
            showVictoryAnimation();
        } else {
            showScoreScreen();
        }
    }, 800);
}

// === VICTORY ANIMATION (gyrophares 5 secondes) ===
function showVictoryAnimation() {
    showScreen('score-screen');

    // Hide score UI during animation
    document.getElementById('score-title').textContent = '';
    document.getElementById('score-value').textContent = '';
    document.getElementById('score-comment').textContent = '';
    const btns = document.querySelector('.score-buttons');
    btns.style.display = 'none';

    // Setup canvas
    let endCanvas = document.getElementById('end-canvas');
    if (!endCanvas) {
        endCanvas = document.createElement('canvas');
        endCanvas.id = 'end-canvas';
        endCanvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none;';
        document.getElementById('score-screen').prepend(endCanvas);
    }

    const endCtx = endCanvas.getContext('2d');
    endCanvas.width = window.innerWidth;
    endCanvas.height = window.innerHeight;

    let victoryStart = Date.now();
    let victoryActive = true;
    flameParticles = [];

    function renderVictory() {
        if (!victoryActive) return;

        const w = endCanvas.width;
        const h = endCanvas.height;
        const elapsed = (Date.now() - victoryStart) / 1000;

        // Draw burnt background
        endCtx.fillStyle = '#0a0a2a';
        endCtx.fillRect(0, 0, w, h);

        if (noehBgBurntImg && noehBgBurntImg.complete && noehBgBurntImg.naturalWidth > 0) {
            const imgRatio = noehBgBurntImg.naturalWidth / noehBgBurntImg.naturalHeight;
            const canvasRatio = w / h;
            let dw, dh, dx, dy;
            if (canvasRatio > imgRatio) {
                dw = w; dh = w / imgRatio; dx = 0; dy = (h - dh) / 2;
            } else {
                dh = h; dw = h * imgRatio; dx = (w - dw) / 2; dy = 0;
            }
            endCtx.drawImage(noehBgBurntImg, dx, dy, dw, dh);
        }

        // Gyrophare effect - alternating red/blue flashing
        const flashSpeed = 4;
        const flash = Math.sin(elapsed * flashSpeed * Math.PI);
        if (flash > 0) {
            endCtx.fillStyle = 'rgba(255, 0, 0, 0.15)';
        } else {
            endCtx.fillStyle = 'rgba(0, 0, 255, 0.15)';
        }
        endCtx.fillRect(0, 0, w, h);

        // Gyrophare beams from bottom corners
        const beamAlpha = 0.25 + Math.abs(flash) * 0.15;
        // Left beam (red)
        endCtx.globalAlpha = flash > 0 ? beamAlpha : 0.05;
        endCtx.fillStyle = '#ff0000';
        endCtx.beginPath();
        endCtx.moveTo(w * 0.1, h);
        endCtx.lineTo(w * 0.3 + Math.sin(elapsed * 2) * w * 0.15, 0);
        endCtx.lineTo(w * 0.0, 0);
        endCtx.closePath();
        endCtx.fill();

        // Right beam (blue)
        endCtx.globalAlpha = flash < 0 ? beamAlpha : 0.05;
        endCtx.fillStyle = '#0044ff';
        endCtx.beginPath();
        endCtx.moveTo(w * 0.9, h);
        endCtx.lineTo(w * 0.7 - Math.sin(elapsed * 2) * w * 0.15, 0);
        endCtx.lineTo(w * 1.0, 0);
        endCtx.closePath();
        endCtx.fill();
        endCtx.globalAlpha = 1;

        // Flame particles
        for (let i = 0; i < 2; i++) {
            flameParticles.push({
                x: Math.random() * w,
                y: h + 10,
                vx: (Math.random() - 0.5) * 1.5,
                vy: -(1.5 + Math.random() * 3),
                life: 1,
                decay: 0.008 + Math.random() * 0.012,
                size: 8 + Math.random() * 15,
                color: ['#ff4500', '#ff6600', '#ff8800', '#ffaa00', '#ffcc00'][Math.floor(Math.random() * 5)]
            });
        }

        for (let i = flameParticles.length - 1; i >= 0; i--) {
            const p = flameParticles[i];
            p.x += p.vx + Math.sin(Date.now() * 0.003 + i) * 0.5;
            p.y += p.vy;
            p.life -= p.decay;
            if (p.life <= 0) { flameParticles.splice(i, 1); continue; }
            endCtx.globalAlpha = p.life * 0.6;
            endCtx.fillStyle = p.color;
            endCtx.beginPath();
            endCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            endCtx.fill();
        }
        endCtx.globalAlpha = 1;

        // Draw Toko getting arrested (bottom center, well positioned)
        if (tokoArreteImg && tokoArreteImg.complete && tokoArreteImg.naturalWidth > 0) {
            const tokoH = h * 0.2;
            const tokoW = tokoH * (tokoArreteImg.naturalWidth / tokoArreteImg.naturalHeight);
            const tokoX = w * 0.5 - tokoW / 2;
            const tokoY = h * 0.72;
            endCtx.drawImage(tokoArreteImg, tokoX, tokoY, tokoW, tokoH);
        }

        // Big flashing text - sized for mobile
        const fontSize1 = Math.min(w * 0.06, 32);
        const fontSize2 = Math.min(w * 0.04, 20);
        endCtx.globalAlpha = 0.7 + Math.abs(flash) * 0.3;
        endCtx.fillStyle = flash > 0 ? '#ff4444' : '#4444ff';
        endCtx.font = `bold ${fontSize1}px 'Press Start 2P', monospace`;
        endCtx.textAlign = 'center';
        endCtx.textBaseline = 'middle';
        endCtx.fillText('POLICE', w / 2, h * 0.12);

        endCtx.fillStyle = '#fff';
        endCtx.globalAlpha = 1;
        endCtx.font = `bold ${fontSize2}px 'Press Start 2P', monospace`;
        endCtx.fillText('TOKO SE FAIT', w / 2, h * 0.19);
        endCtx.fillText('ARRETER', w / 2, h * 0.24);

        if (flameParticles.length > 150) flameParticles = flameParticles.slice(-100);

        // After 5 seconds, show score screen
        if (elapsed >= 5) {
            victoryActive = false;
            showFinalScoreScreen();
            return;
        }

        requestAnimationFrame(renderVictory);
    }

    renderVictory();
}

function showFinalScoreScreen() {
    // Show score UI
    document.getElementById('score-title').textContent = 'Noeh';
    document.getElementById('score-value').textContent = score;
    const btns = document.querySelector('.score-buttons');
    btns.style.display = 'flex';

    let comment = NOEH_COMMENTS[0].text;
    for (const c of NOEH_COMMENTS) {
        if (score >= c.min) comment = c.text;
    }
    document.getElementById('score-comment').textContent = comment;

    // Setup end canvas with burnt bg + flames + toko
    setupEndCanvas(true);
}

function showScoreScreen() {
    showScreen('score-screen');
    document.getElementById('score-title').textContent = 'Noeh';
    document.getElementById('score-value').textContent = score;
    const btns = document.querySelector('.score-buttons');
    btns.style.display = 'flex';

    let comment = NOEH_COMMENTS[0].text;
    for (const c of NOEH_COMMENTS) {
        if (score >= c.min) comment = c.text;
    }
    document.getElementById('score-comment').textContent = comment;

    setupEndCanvas(false);
}

function setupEndCanvas(burnt) {
    let endCanvas = document.getElementById('end-canvas');
    if (!endCanvas) {
        endCanvas = document.createElement('canvas');
        endCanvas.id = 'end-canvas';
        endCanvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none;';
        document.getElementById('score-screen').prepend(endCanvas);
    }

    const endCtx = endCanvas.getContext('2d');
    endCanvas.width = window.innerWidth;
    endCanvas.height = window.innerHeight;

    const img = burnt ? noehBgBurntImg : noehBgImg;

    function drawEndBg() {
        const w = endCanvas.width;
        const h = endCanvas.height;
        endCtx.fillStyle = '#0a0a2a';
        endCtx.fillRect(0, 0, w, h);

        if (img && img.complete && img.naturalWidth > 0) {
            const imgRatio = img.naturalWidth / img.naturalHeight;
            const canvasRatio = w / h;
            let dw, dh, dx, dy;
            if (canvasRatio > imgRatio) {
                dw = w; dh = w / imgRatio; dx = 0; dy = (h - dh) / 2;
            } else {
                dh = h; dw = h * imgRatio; dx = (w - dw) / 2; dy = 0;
            }
            endCtx.globalAlpha = 0.4;
            endCtx.drawImage(img, dx, dy, dw, dh);
            endCtx.globalAlpha = 1;
        }
    }

    if (burnt) {
        flameParticles = [];
        flameActive = true;

        function renderFlames() {
            if (!flameActive) return;

            drawEndBg();

            const w = endCanvas.width;
            const h = endCanvas.height;

            for (let i = 0; i < 3; i++) {
                flameParticles.push({
                    x: Math.random() * w,
                    y: h + 10,
                    vx: (Math.random() - 0.5) * 1.5,
                    vy: -(1.5 + Math.random() * 3),
                    life: 1,
                    decay: 0.008 + Math.random() * 0.012,
                    size: 8 + Math.random() * 15,
                    color: ['#ff4500', '#ff6600', '#ff8800', '#ffaa00', '#ffcc00'][Math.floor(Math.random() * 5)]
                });
            }

            for (let i = flameParticles.length - 1; i >= 0; i--) {
                const p = flameParticles[i];
                p.x += p.vx + Math.sin(Date.now() * 0.003 + i) * 0.5;
                p.y += p.vy;
                p.life -= p.decay;
                if (p.life <= 0) { flameParticles.splice(i, 1); continue; }
                endCtx.globalAlpha = p.life * 0.6;
                endCtx.fillStyle = p.color;
                endCtx.beginPath();
                endCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
                endCtx.fill();
            }
            endCtx.globalAlpha = 1;

            // Toko arrested - bottom center
            if (tokoArreteImg && tokoArreteImg.complete && tokoArreteImg.naturalWidth > 0) {
                const tokoH = h * 0.2;
                const tokoW = tokoH * (tokoArreteImg.naturalWidth / tokoArreteImg.naturalHeight);
                const tokoX = w * 0.5 - tokoW / 2;
                const tokoY = h * 0.72;
                endCtx.drawImage(tokoArreteImg, tokoX, tokoY, tokoW, tokoH);
            }

            if (flameParticles.length > 200) flameParticles = flameParticles.slice(-150);
            flameAnimFrame = requestAnimationFrame(renderFlames);
        }

        renderFlames();
    } else {
        drawEndBg();
    }
}

function restartGame() {
    flameActive = false;
    cancelAnimationFrame(flameAnimFrame);
    startCinematic();
}

function goToSelect() {
    flameActive = false;
    cancelAnimationFrame(flameAnimFrame);
    showScreen('select-screen');
}

// === WINDOW RESIZE ===
window.addEventListener('resize', () => {
    if (gameActive) resizeCanvas();
});

// === LAUNCH ===
window.addEventListener('DOMContentLoaded', () => {
    init();
});
