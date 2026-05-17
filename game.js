// Retro Arcade Brick Breaker Game Logic

// --- Web Audio API retro sound synthesis class ---
class RetroSound {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.muted = false;
        this.bgmSequencer = null;
    }

    init() {
        if (this.ctx) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContextClass();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(0.3, this.ctx.currentTime); // Master Volume
            this.masterGain.connect(this.ctx.destination);
            
            // Initialize BGM sequencer
            this.bgmSequencer = new RetroBGM(this);
        } catch (e) {
            console.error("Web Audio API is not supported in this browser", e);
        }
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setMute(muteState) {
        this.muted = muteState;
        if (this.masterGain) {
            this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.3, this.ctx.currentTime);
        }
        
        if (this.bgmSequencer) {
            if (this.muted) {
                this.bgmSequencer.stop();
            } else if (gameRunning && !gamePaused) {
                this.bgmSequencer.start();
            }
        }
    }

    playBouncePaddle() {
        if (!this.ctx || this.muted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'triangle'; // Retro mellow sound
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.12);
        
        gainNode.gain.setValueAtTime(0.25, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }

    playBounceWall() {
        if (!this.ctx || this.muted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'square';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        
        gainNode.gain.setValueAtTime(0.12, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    }

    playBreakBrick(strength = 1, comboCount = 0) {
        if (!this.ctx || this.muted) return;
        this.resume();

        // 1. Noise part (Explosion crunch)
        const bufferSize = this.ctx.sampleRate * 0.15;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        // Harder bricks have deeper sound, higher combos have brighter sound
        const baseFreq = strength > 1 ? 250 : 400;
        const freqShift = Math.min(comboCount * 30, 300);
        filter.frequency.setValueAtTime(baseFreq + freqShift, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.15);
        
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);
        
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.masterGain);
        noise.start();

        // 2. Synthesizer chime part (Combo feedback)
        const osc = this.ctx.createOscillator();
        const toneGain = this.ctx.createGain();
        
        osc.type = 'sine';
        // Frequency goes up with higher combos
        const pitch = 300 + (strength > 1 ? 50 : 150) + (comboCount * 40);
        osc.frequency.setValueAtTime(pitch, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(pitch * 1.5, this.ctx.currentTime + 0.1);
        
        toneGain.gain.setValueAtTime(0.12, this.ctx.currentTime);
        toneGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
        
        osc.connect(toneGain);
        toneGain.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playLaserShoot() {
        if (!this.ctx || this.muted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(110, this.ctx.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playPowerUpDrop() {
        if (!this.ctx || this.muted) return;
        this.resume();

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(300, this.ctx.currentTime + 0.2);
        
        gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    }

    playPowerUpCollect() {
        if (!this.ctx || this.muted) return;
        this.resume();

        const now = this.ctx.currentTime;
        // Rising arpeggio: C5 -> E5 -> G5 -> C6
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + (index * 0.05));
            
            gain.gain.setValueAtTime(0.1, now + (index * 0.05));
            gain.gain.exponentialRampToValueAtTime(0.001, now + (index * 0.05) + 0.08);
            
            osc.connect(gain);
            gain.connect(this.masterGain);
            
            osc.start(now + (index * 0.05));
            osc.stop(now + (index * 0.05) + 0.08);
        });
    }

    playGameOver() {
        if (!this.ctx || this.muted) return;
        this.resume();
        if (this.bgmSequencer) this.bgmSequencer.stop();

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.8);
        
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        osc.start(now);
        osc.stop(now + 0.8);
    }

    playLevelUp() {
        if (!this.ctx || this.muted) return;
        this.resume();
        if (this.bgmSequencer) this.bgmSequencer.stop();

        const now = this.ctx.currentTime;
        // Triumphant retro melody: C5 -> G5 -> C6
        const melody = [523.25, 783.99, 1046.50];
        melody.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(freq, now + (idx * 0.12));
            
            gain.gain.setValueAtTime(0.15, now + (idx * 0.12));
            gain.gain.exponentialRampToValueAtTime(0.001, now + (idx * 0.12) + 0.25);
            
            osc.connect(gain);
            gain.connect(this.masterGain);
            
            osc.start(now + (idx * 0.12));
            osc.stop(now + (idx * 0.12) + 0.25);
        });
    }

    // Secondary retro drum synthesizers for BGM
    playSnare(duration, filterFreq, decay) {
        if (!this.ctx || this.muted) return;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(filterFreq, this.ctx.currentTime);
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.04, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + decay);
        
        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);
        noise.start();
    }

    playKick() {
        if (!this.ctx || this.muted) return;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.12);
        
        gainNode.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
        
        osc.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }
}

// Retro BGM Sequencer
class RetroBGM {
    constructor(soundClass) {
        this.sound = soundClass;
        this.isPlaying = false;
        this.step = 0;
        this.timerId = null;
        // groovy synthwave bass loop note sequence
        this.notes = [
            'A2', 'A2', 'C3', 'E3', 'D3', 'D3', 'F3', 'G3',
            'A2', 'A2', 'C3', 'E3', 'E3', 'D3', 'C3', 'G2'
        ];
        this.frequencies = {
            'A2': 110.00, 'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 
            'F3': 174.61, 'G3': 196.00, 'G2': 98.00
        };
    }
    
    start() {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.step = 0;
        this.playLoop();
    }
    
    stop() {
        this.isPlaying = false;
        if (this.timerId) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
    }
    
    playLoop() {
        if (!this.isPlaying || !this.sound.ctx || this.sound.muted) return;
        
        const note = this.notes[this.step % this.notes.length];
        const freq = this.frequencies[note];
        
        // 1. Play simple retro synth triangle bass pluck
        const osc = this.sound.ctx.createOscillator();
        const gain = this.sound.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.sound.ctx.currentTime);
        
        gain.gain.setValueAtTime(0.06, this.sound.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.sound.ctx.currentTime + 0.18);
        
        osc.connect(gain);
        gain.connect(this.sound.masterGain);
        
        osc.start();
        osc.stop(this.sound.ctx.currentTime + 0.2);
        
        // 2. Play retro drum components
        if (this.step % 4 === 0) {
            // Strong downbeat kick drum
            this.sound.playKick();
        } else if (this.step % 4 === 2) {
            // Backbeat snare crack
            this.sound.playSnare(0.08, 1500, 0.08);
        } else {
            // Subtle offbeat closed hi-hat click
            this.sound.playSnare(0.02, 5000, 0.01);
        }
        
        this.step++;
        // 120 BPM: 0.25 seconds per eighth-note beat (faster sequence)
        this.timerId = setTimeout(() => this.playLoop(), 220);
    }
}

// --- Main Game Setup ---
const sound = new RetroSound();

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game States
let gameRunning = false;
let gamePaused = false;
let score = 0;
let highScore = parseInt(localStorage.getItem("brick_highScore")) || 0;
let lives = 3;
let maxLives = 5;
let currentLevel = 1;
const maxLevels = 5;
let comboCount = 0;
let maxComboRecorded = 0;

// Screen Shake variables
let shakeDuration = 0;
let shakeIntensity = 0;

// Game Entities State variables
let paddle = {
    x: 350,
    y: 550,
    width: 100,
    height: 16,
    speed: 10,
    normalWidth: 100,
    expandedWidth: 160,
    glowColor: "#00f0ff"
};

let balls = [];
let bricks = [];
let powerUps = [];
let lasers = [];
let particles = [];
let floatingTexts = [];

// Active powerup timers (in ms)
let activePowerUps = {
    laser: 0,
    shield: 0,
    expand: 0,
    slow: 0
};
const POWERUP_DURATION = 8000; // 8 seconds duration

// Inputs
let rightPressed = false;
let leftPressed = false;
let lastMouseX = null;

// Initialize high score display
document.getElementById("highScoreVal").innerText = highScore;

// --- Bricks Level Layouts Generator ---
function initBricks(level) {
    bricks = [];
    const colors = ["#ff007f", "#9d00ff", "#00f0ff", "#39ff14", "#fffb00", "#ff5500"];
    
    if (level === 1) {
        // LEVEL 1: CLASSIC RAINBOW LAYOUT (5 rows)
        const rowCount = 5;
        const colCount = 8;
        const width = 80;
        const height = 24;
        const padding = 10;
        const offsetTop = 50;
        const offsetLeft = 45;
        
        for (let c = 0; c < colCount; c++) {
            for (let r = 0; r < rowCount; r++) {
                const bx = c * (width + padding) + offsetLeft;
                const by = r * (height + padding) + offsetTop;
                bricks.push({
                    x: bx,
                    y: by,
                    width: width,
                    height: height,
                    color: colors[r % colors.length],
                    strength: 1,
                    maxStrength: 1,
                    points: 100 * (rowCount - r),
                    type: 'normal'
                });
            }
        }
    } else if (level === 2) {
        // LEVEL 2: RETRO SPACE INVADER LAYOUT
        const invaderGrid = [
            [0,0,1,0,0,0,0,1,0,0],
            [0,0,0,1,0,0,1,0,0,0],
            [0,0,1,1,1,1,1,1,0,0],
            [0,1,1,0,1,1,0,1,1,0],
            [1,1,1,1,1,1,1,1,1,1],
            [1,0,1,1,1,1,1,1,0,1],
            [1,0,1,0,0,0,0,1,0,1],
            [0,0,0,1,1,1,1,0,0,0]
        ];
        
        const width = 60;
        const height = 22;
        const padding = 8;
        const offsetTop = 45;
        const offsetLeft = 60;
        
        for (let r = 0; r < invaderGrid.length; r++) {
            for (let c = 0; c < invaderGrid[r].length; c++) {
                if (invaderGrid[r][c] === 1) {
                    const bx = c * (width + padding) + offsetLeft;
                    const by = r * (height + padding) + offsetTop;
                    
                    // Invader core (yellow/pink) is stronger
                    const isCore = r >= 2 && r <= 4 && c >= 3 && c <= 6;
                    bricks.push({
                        x: bx,
                        y: by,
                        width: width,
                        height: height,
                        color: isCore ? "#fffb00" : "#9d00ff",
                        strength: isCore ? 2 : 1,
                        maxStrength: isCore ? 2 : 1,
                        points: isCore ? 300 : 150,
                        type: isCore ? 'solid' : 'normal'
                    });
                }
            }
        }
    } else if (level === 3) {
        // LEVEL 3: ARMORED FORTRESS SHIELD LAYOUT
        // Unbreakable metal blocks block direct access to golden blocks behind.
        const width = 72;
        const height = 24;
        const padding = 10;
        
        // Row 0: Golden blocks (Super high score)
        for (let c = 0; c < 9; c++) {
            bricks.push({
                x: c * (width + padding) + 40,
                y: 50,
                width: width,
                height: height,
                color: "#fffb00", // Yellow gold
                strength: 3,
                maxStrength: 3,
                points: 1000,
                type: 'solid'
            });
        }
        
        // Row 1: Heavy armor shield blocks
        for (let c = 0; c < 9; c++) {
            bricks.push({
                x: c * (width + padding) + 40,
                y: 84,
                width: width,
                height: height,
                color: "#39ff14", // Green neon
                strength: 2,
                maxStrength: 2,
                points: 400,
                type: 'solid'
            });
        }
        
        // Row 2: Alternating Unbreakable Steel Blocks and Standard blocks
        for (let c = 0; c < 9; c++) {
            const isUnbreakable = c % 2 === 1;
            bricks.push({
                x: c * (width + padding) + 40,
                y: 118,
                width: width,
                height: height,
                color: isUnbreakable ? "#c0c0c0" : "#ff007f",
                strength: isUnbreakable ? Infinity : 1,
                maxStrength: isUnbreakable ? Infinity : 1,
                points: isUnbreakable ? 0 : 200,
                type: isUnbreakable ? 'unbreakable' : 'normal'
            });
        }
        
        // Dynamic decorative side towers
        for (let r = 0; r < 3; r++) {
            bricks.push({
                x: 10,
                y: 150 + r * 30,
                width: 25,
                height: 20,
                color: "#00f0ff",
                strength: 1,
                maxStrength: 1,
                points: 150,
                type: 'normal'
            });
            bricks.push({
                x: 765,
                y: 150 + r * 30,
                width: 25,
                height: 20,
                color: "#00f0ff",
                strength: 1,
                maxStrength: 1,
                points: 150,
                type: 'normal'
            });
        }
    } else if (level === 4) {
        // LEVEL 4: CYBER CROSS GRID
        const width = 64;
        const height = 24;
        const padding = 12;
        
        for (let r = 0; r < 7; r++) {
            for (let c = 0; c < 9; c++) {
                // Draw diagonal crosses
                if (r === c || r + c === 8) {
                    const bx = c * (width + padding) + 60;
                    const by = r * (height + padding) + 60;
                    
                    const isCenter = r === 3 && c === 4;
                    const isEdge = r === 0 || r === 6;
                    
                    bricks.push({
                        x: bx,
                        y: by,
                        width: width,
                        height: height,
                        color: isCenter ? "#ff007f" : (isEdge ? "#c0c0c0" : "#00f0ff"),
                        strength: isEdge ? Infinity : (isCenter ? 3 : 1),
                        maxStrength: isEdge ? Infinity : (isCenter ? 3 : 1),
                        points: isEdge ? 0 : (isCenter ? 1200 : 250),
                        type: isEdge ? 'unbreakable' : (isCenter ? 'solid' : 'normal')
                    });
                }
            }
        }
    } else if (level === 5) {
        // LEVEL 5: THE FINAL BOSS MATRIX (Complex & intense)
        const width = 58;
        const height = 20;
        const padding = 6;
        const offsetTop = 40;
        const offsetLeft = 50;
        
        for (let r = 0; r < 9; r++) {
            for (let c = 0; c < 11; c++) {
                const bx = c * (width + padding) + offsetLeft;
                const by = r * (height + padding) + offsetTop;
                
                // Form a boss skull grid shape
                const emptySpots = [
                    [0,0],[0,1],[0,9],[0,10],
                    [1,0],[1,10],
                    [6,0],[6,10],
                    [7,0],[7,1],[7,9],[7,10],
                    [8,0],[8,1],[8,2],[8,8],[8,9],[8,10]
                ];
                
                const isEmpty = emptySpots.some(spot => spot[0] === r && spot[1] === c);
                if (isEmpty) continue;
                
                let type = 'normal';
                let color = colors[r % colors.length];
                let strength = 1;
                let points = 200;
                
                // Solid glowing eyes
                if ((r === 3 && (c === 3 || c === 7)) || (r === 4 && (c === 3 || c === 7))) {
                    type = 'solid';
                    color = "#39ff14"; // Eerie lime green eyes
                    strength = 3;
                    points = 800;
                } 
                // Unbreakable teeth/horns
                else if ((r === 1 && (c === 2 || c === 8)) || (r === 6 && (c === 2 || c === 8))) {
                    type = 'unbreakable';
                    color = "#ffffff";
                    strength = Infinity;
                    points = 0;
                }
                // Solid armored jaw
                else if (r === 5) {
                    type = 'solid';
                    color = "#9d00ff";
                    strength = 2;
                    points = 500;
                }
                
                bricks.push({
                    x: bx,
                    y: by,
                    width: width,
                    height: height,
                    color: color,
                    strength: strength,
                    maxStrength: strength,
                    points: points,
                    type: type
                });
            }
        }
    }
}

// --- Ball Operations ---
function createBall(x, y, angle = -Math.PI / 3, speed = 4.5) {
    balls.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 8,
        speed: speed,
        trail: [],
        maxTrailLength: 10
    });
}

// Reset Game Entities for next life / stage
function resetBallAndPaddle() {
    balls = [];
    createBall(paddle.x + paddle.width / 2, paddle.y - 12, -Math.PI/3 - Math.random()*Math.PI/6, activePowerUps.slow > 0 ? 3.0 : 5.0);
    
    // Clear active temporary powerups except shield
    activePowerUps.laser = 0;
    activePowerUps.expand = 0;
    activePowerUps.slow = 0;
    paddle.width = paddle.normalWidth;
    lasers = [];
}

// --- Screen Shake Mechanism ---
function triggerScreenShake(duration, intensity) {
    shakeDuration = duration;
    shakeIntensity = intensity;
}

// --- Sound On/Off Button Toggle Trigger ---
const soundToggleBtn = document.getElementById("soundToggleBtn");
soundToggleBtn.addEventListener("click", () => {
    sound.init(); // ensure Web Audio is initialized on click
    const isMuted = !sound.muted;
    sound.setMute(isMuted);
    
    if (isMuted) {
        soundToggleBtn.classList.add("muted");
        soundToggleBtn.innerHTML = `🎵 BGM OFF`;
    } else {
        soundToggleBtn.classList.remove("muted");
        soundToggleBtn.innerHTML = `🎵 BGM ON`;
    }
});

// --- Floating Combo/Score Popups Generator ---
function createFloatingText(x, y, text, color, isBig = false) {
    floatingTexts.push({
        x: x,
        y: y,
        text: text,
        color: color,
        scale: isBig ? 1.6 : 1.0,
        vy: -1.2,
        alpha: 1.0,
        life: 50 // frames
    });
}

// --- Particle Explosion Generator ---
function createExplosion(x, y, color, count = 15) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = 1.5 + Math.random() * 4.5;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity,
            size: 2 + Math.random() * 4,
            color: color,
            alpha: 1.0,
            decay: 0.015 + Math.random() * 0.02,
            gravity: 0.12
        });
    }
}

// --- Drop Power-Up Item Randomly ---
function checkDropPowerUp(x, y) {
    // 22% chance of dropping a power-up
    if (Math.random() < 0.22) {
        const types = ['laser', 'multiball', 'expand', 'slow', 'shield'];
        // Equal weighting
        const type = types[Math.floor(Math.random() * types.length)];
        
        let color = "#ffffff";
        switch (type) {
            case 'laser': color = "#ff3333"; break;
            case 'multiball': color = "#9d00ff"; break;
            case 'expand': color = "#39ff14"; break;
            case 'slow': color = "#fffb00"; break;
            case 'shield': color = "#00f0ff"; break;
        }

        powerUps.push({
            x: x,
            y: y,
            type: type,
            color: color,
            speed: 2.0,
            size: 16 // floating square icon
        });
        sound.playPowerUpDrop();
    }
}

// --- Laser Blaster Trigger ---
function shootLasers() {
    if (activePowerUps.laser <= 0) return;
    
    // Shoot two lasers from the paddle boundaries
    lasers.push({
        x: paddle.x + 8,
        y: paddle.y - 10,
        vy: -7,
        width: 4,
        height: 15
    });
    lasers.push({
        x: paddle.x + paddle.width - 12,
        y: paddle.y - 10,
        vy: -7,
        width: 4,
        height: 15
    });
    
    sound.playLaserShoot();
    triggerScreenShake(8, 2); // Tiny screen shake per shot
}

// --- UI Overlay Helper to Start/Pause/Over Games ---
function showScreen(screenId) {
    const screens = ["startScreen", "gameOverScreen", "gameClearScreen", "pauseScreen"];
    screens.forEach(id => {
        const screenEl = document.getElementById(id);
        if (id === screenId) {
            screenEl.classList.remove("hidden");
        } else {
            screenEl.classList.add("hidden");
        }
    });
}

function startGame() {
    sound.init(); // Initialize audio context on player gesture
    sound.resume();
    
    // Set initial values
    score = 0;
    lives = 3;
    currentLevel = 1;
    comboCount = 0;
    maxComboRecorded = 0;
    updateLivesUI();
    document.getElementById("scoreVal").innerText = score;
    document.getElementById("levelVal").innerText = currentLevel;
    
    initBricks(currentLevel);
    resetBallAndPaddle();
    
    activePowerUps.shield = 0;
    powerUps = [];
    particles = [];
    floatingTexts = [];
    
    gameRunning = true;
    gamePaused = false;
    showScreen(""); // Hide all screens
    
    if (sound.bgmSequencer && !sound.muted) {
        sound.bgmSequencer.start();
    }
    
    sound.playPowerUpCollect(); // Triumphant start sound
}

function nextStage() {
    currentLevel++;
    if (currentLevel > maxLevels) {
        // Beat the game!
        gameRunning = false;
        sound.playLevelUp();
        if (sound.bgmSequencer) sound.bgmSequencer.stop();
        
        // Update high score
        if (score > highScore) {
            highScore = score;
            localStorage.setItem("brick_highScore", highScore);
            document.getElementById("highScoreVal").innerText = highScore;
        }
        
        document.getElementById("clearScore").innerText = score;
        document.getElementById("clearCombo").innerText = maxComboRecorded;
        showScreen("gameClearScreen");
        return;
    }
    
    document.getElementById("levelVal").innerText = currentLevel;
    initBricks(currentLevel);
    resetBallAndPaddle();
    
    powerUps = [];
    particles = [];
    floatingTexts = [];
    
    sound.playLevelUp();
    triggerScreenShake(25, 6);
    createFloatingText(400, 300, `LEVEL ${currentLevel} START!`, "#00f0ff", true);
}

function handleGameOver() {
    gameRunning = false;
    sound.playGameOver();
    if (sound.bgmSequencer) sound.bgmSequencer.stop();
    
    // Save high score
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("brick_highScore", highScore);
        document.getElementById("highScoreVal").innerText = highScore;
    }
    
    document.getElementById("finalScore").innerText = score;
    document.getElementById("finalCombo").innerText = maxComboRecorded;
    showScreen("gameOverScreen");
}

function updateLivesUI() {
    const livesList = document.getElementById("livesList");
    livesList.innerHTML = "";
    for (let i = 0; i < maxLives; i++) {
        const heart = document.createElement("div");
        heart.className = "life-heart" + (i >= lives ? " lost" : "");
        livesList.appendChild(heart);
    }
}

// Pause/Resume toggling
function togglePause() {
    if (!gameRunning) return;
    gamePaused = !gamePaused;
    
    if (gamePaused) {
        showScreen("pauseScreen");
        if (sound.bgmSequencer) sound.bgmSequencer.stop();
    } else {
        showScreen("");
        if (sound.bgmSequencer && !sound.muted) sound.bgmSequencer.start();
    }
}

// --- Inputs Handling Event Listeners ---
document.addEventListener("keydown", (e) => {
    sound.init(); // Activate sound on first keypress
    if (e.key === "Right" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        rightPressed = true;
    } else if (e.key === "Left" || e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        leftPressed = true;
    } else if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        shootLasers();
    } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
        togglePause();
    }
});

document.addEventListener("keyup", (e) => {
    if (e.key === "Right" || e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        rightPressed = false;
    } else if (e.key === "Left" || e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        leftPressed = false;
    }
});

// Smooth Mouse control matching coordinate scale
canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    // Translate client mouse location scale to 800 width internal canvas space
    const relativeX = e.clientX - rect.left;
    const canvasScaleX = canvas.width / rect.width;
    lastMouseX = relativeX * canvasScaleX;
});

canvas.addEventListener("mousedown", (e) => {
    sound.init();
    if (gameRunning && !gamePaused && e.button === 0) {
        shootLasers();
    }
});

// Mobile/Touch Support for seamless dragging
canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches.length > 0) {
        const rect = canvas.getBoundingClientRect();
        const relativeX = e.touches[0].clientX - rect.left;
        const canvasScaleX = canvas.width / rect.width;
        lastMouseX = relativeX * canvasScaleX;
    }
}, { passive: false });

canvas.addEventListener("touchstart", (e) => {
    sound.init();
    if (gameRunning && !gamePaused) {
        shootLasers();
    }
});

// Wire UI click handlers
document.getElementById("startBtn").addEventListener("click", startGame);
document.getElementById("restartBtn").addEventListener("click", startGame);
document.getElementById("clearRestartBtn").addEventListener("click", startGame);
document.getElementById("resumeBtn").addEventListener("click", togglePause);

// --- Game Object Updates & Physics Core ---
function updatePhysics(dt) {
    if (!gameRunning || gamePaused) return;

    // 1. Move Paddle smoothly based on Keyboard or Mouse input
    if (lastMouseX !== null) {
        // Drag paddle center directly to mouse x
        paddle.x = lastMouseX - paddle.width / 2;
    } else {
        if (rightPressed) {
            paddle.x += paddle.speed;
        } else if (leftPressed) {
            paddle.x -= paddle.speed;
        }
    }
    
    // Bounds clamping
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x > canvas.width - paddle.width) paddle.x = canvas.width - paddle.width;

    // 2. Active power-up remaining time countdowns
    Object.keys(activePowerUps).forEach(key => {
        if (activePowerUps[key] > 0) {
            activePowerUps[key] -= dt;
            if (activePowerUps[key] <= 0) {
                activePowerUps[key] = 0;
                // Power-up expiration callbacks
                if (key === 'expand') {
                    paddle.width = paddle.normalWidth;
                    createFloatingText(paddle.x + paddle.width/2, paddle.y, "PADDLE SHRUNK", "#ff3333");
                }
            }
        }
    });

    // Sync power-up UI bars
    updatePowerUpsUI();

    // 3. Update active laser projectiles
    for (let i = lasers.length - 1; i >= 0; i--) {
        const laser = lasers[i];
        laser.y += laser.vy;
        
        // Remove out-of-bounds lasers
        if (laser.y < -20) {
            lasers.splice(i, 1);
            continue;
        }
        
        // Check collision between laser and bricks
        let hitLaser = false;
        for (let b = 0; b < bricks.length; b++) {
            const brick = bricks[b];
            if (laser.x >= brick.x && laser.x <= brick.x + brick.width &&
                laser.y >= brick.y && laser.y <= brick.y + brick.height) {
                
                hitLaser = true;
                lasers.splice(i, 1);
                
                // Handle brick damage by laser
                if (brick.type !== 'unbreakable') {
                    brick.strength--;
                    
                    if (brick.strength <= 0) {
                        createExplosion(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color);
                        sound.playBreakBrick(brick.maxStrength, comboCount);
                        score += brick.points;
                        document.getElementById("scoreVal").innerText = score;
                        checkDropPowerUp(brick.x + brick.width / 2, brick.y + brick.height / 2);
                        bricks.splice(b, 1);
                    } else {
                        // Brick hit but not destroyed
                        createExplosion(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color, 4);
                        sound.playBounceWall();
                    }
                } else {
                    // Hit unbreakable metal block
                    sound.playBounceWall();
                }
                break; // stop inner loop since laser hit a brick
            }
        }
    }

    // 4. Update falling powerup items
    for (let i = powerUps.length - 1; i >= 0; i--) {
        const p = powerUps[i];
        p.y += p.speed;
        
        // Remove out-of-bounds items
        if (p.y > canvas.height + 50) {
            powerUps.splice(i, 1);
            continue;
        }
        
        // Paddle collision check
        if (p.y + p.size >= paddle.y && p.y <= paddle.y + paddle.height &&
            p.x + p.size >= paddle.x && p.x <= paddle.x + paddle.width) {
            
            // Activate Power Up
            activatePowerUp(p.type);
            powerUps.splice(i, 1);
            continue;
        }
    }

    // 5. Update balls positions, trails, and wall/brick/paddle bounces
    if (balls.length === 0) {
        // Safeguard if all balls are gone
        lives--;
        updateLivesUI();
        if (lives <= 0) {
            handleGameOver();
        } else {
            resetBallAndPaddle();
        }
        return;
    }

    for (let i = balls.length - 1; i >= 0; i--) {
        const ball = balls[i];
        
        // Slow-mo ball powerup adjusting velocity
        const targetSpeed = activePowerUps.slow > 0 ? 3.2 : 5.8;
        const currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        if (Math.abs(currentSpeed - targetSpeed) > 0.1) {
            // Gradually transition speed
            const ratio = targetSpeed / currentSpeed;
            ball.vx *= ratio;
            ball.vy *= ratio;
        }

        // Add to trailing history
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > ball.maxTrailLength) {
            ball.trail.shift();
        }

        // Apply movement vector
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Wall collisions (Left/Right)
        if (ball.x - ball.radius < 0) {
            ball.x = ball.radius;
            ball.vx = -ball.vx;
            sound.playBounceWall();
            triggerScreenShake(6, 1.5);
        } else if (ball.x + ball.radius > canvas.width) {
            ball.x = canvas.width - ball.radius;
            ball.vx = -ball.vx;
            sound.playBounceWall();
            triggerScreenShake(6, 1.5);
        }

        // Wall collisions (Top)
        if (ball.y - ball.radius < 0) {
            ball.y = ball.radius;
            ball.vy = -ball.vy;
            sound.playBounceWall();
            triggerScreenShake(6, 1.5);
        }

        // Fall below bottom screen edge
        if (ball.y + ball.radius > canvas.height) {
            // Check if active bottom shield saves it
            if (activePowerUps.shield > 0) {
                activePowerUps.shield = 0; // consumed
                ball.y = canvas.height - ball.radius - 12;
                ball.vy = -Math.abs(ball.vy);
                sound.playBouncePaddle();
                triggerScreenShake(15, 4);
                createFloatingText(ball.x, canvas.height - 25, "SHIELD SAVED!", "#00f0ff", true);
                continue;
            }

            // Remove this ball
            balls.splice(i, 1);
            
            // If it was the last ball, player loses a life
            if (balls.length === 0) {
                lives--;
                updateLivesUI();
                comboCount = 0; // break combo sequence
                
                if (lives <= 0) {
                    handleGameOver();
                } else {
                    sound.playGameOver(); // play retro death chime
                    triggerScreenShake(30, 8);
                    resetBallAndPaddle();
                }
            }
            continue;
        }

        // Paddle Collision detection (Simple robust box-circle mapping)
        if (ball.y + ball.radius >= paddle.y && ball.y - ball.radius <= paddle.y + paddle.height &&
            ball.x + ball.radius >= paddle.x && ball.x - ball.radius <= paddle.x + paddle.width) {
            
            // Push ball out of paddle to avoid gluing glitch
            ball.y = paddle.y - ball.radius;
            
            // Dynamic angle reflection: bounce direction is decided by WHERE the ball hits the paddle
            const hitPoint = (ball.x - paddle.x) / paddle.width; // 0.0 (left edge) to 1.0 (right edge)
            const angleOffset = (hitPoint - 0.5) * (Math.PI / 2.5); // Range -40deg to +40deg deviation
            
            // Re-reflect velocity upwards
            const currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            const baseAngle = -Math.PI / 2; // Straight up
            const newAngle = baseAngle + angleOffset;
            
            ball.vx = Math.cos(newAngle) * currentSpeed;
            ball.vy = Math.sin(newAngle) * currentSpeed;
            
            // Reset combo since the ball hit the paddle (resets scoring combo streak)
            if (comboCount > 2) {
                createFloatingText(paddle.x + paddle.width/2, paddle.y - 20, `COMBO RESET`, "#a08ebb");
            }
            comboCount = 0;
            
            sound.playBouncePaddle();
            triggerScreenShake(10, 2.5);
            
            // Visual bounce ring particles
            createBounceParticles(ball.x, paddle.y, ball.radius * 2);
            continue;
        }

        // Brick collision detection
        for (let b = bricks.length - 1; b >= 0; b--) {
            const brick = bricks[b];
            
            // AABB vs Circle robust projection check
            const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
            const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
            
            const distanceX = ball.x - closestX;
            const distanceY = ball.y - closestY;
            const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
            
            if (distanceSquared < ball.radius * ball.radius) {
                // Hit detected! Calculate bounce normal vector
                let overlapX = ball.radius - Math.abs(distanceX);
                let overlapY = ball.radius - Math.abs(distanceY);
                
                // Decide which side of the brick was hit based on smallest overlap penetration
                if (distanceX === 0) overlapX = Infinity; // ball center inside X bounds
                if (distanceY === 0) overlapY = Infinity; // ball center inside Y bounds
                
                if (overlapX < overlapY) {
                    ball.vx = distanceX > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx);
                    ball.x += distanceX > 0 ? overlapX : -overlapX;
                } else {
                    ball.vy = distanceY > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy);
                    ball.y += distanceY > 0 ? overlapY : -overlapY;
                }

                // Handle brick durability damage
                if (brick.type !== 'unbreakable') {
                    brick.strength--;
                    comboCount++;
                    
                    if (comboCount > maxComboRecorded) {
                        maxComboRecorded = comboCount;
                    }

                    // Score calculation with combo multiplication
                    const comboMultiplier = 1 + Math.floor(comboCount / 3);
                    const scoredAmount = brick.points * comboMultiplier;
                    score += scoredAmount;
                    document.getElementById("scoreVal").innerText = score;

                    // Trigger screen shake scale based on combo intensity
                    const shakeAmt = Math.min(2 + comboCount * 0.8, 12);
                    triggerScreenShake(12, shakeAmt);

                    if (brick.strength <= 0) {
                        // Destroyed brick! Complete particle burst
                        createExplosion(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color);
                        sound.playBreakBrick(brick.maxStrength, comboCount);
                        
                        // Check random item drop
                        checkDropPowerUp(brick.x + brick.width / 2, brick.y + brick.height / 2);
                        
                        // Floating Score and Combo Notification
                        if (comboCount >= 3) {
                            createFloatingText(brick.x + brick.width/2, brick.y, `+${scoredAmount} (COMBO x${comboMultiplier}!)`, "#ff007f", true);
                        } else {
                            createFloatingText(brick.x + brick.width/2, brick.y, `+${scoredAmount}`, "#ffffff");
                        }
                        
                        bricks.splice(b, 1);
                    } else {
                        // Damage registered but still standing
                        createExplosion(closestX, closestY, brick.color, 5);
                        sound.playBounceWall();
                        createFloatingText(brick.x + brick.width/2, brick.y, "CRACK!", "#fffb00");
                    }
                } else {
                    // Hit unbreakable block (no combo increments, just basic reflection bounce)
                    sound.playBounceWall();
                    triggerScreenShake(8, 2.5);
                    createExplosion(closestX, closestY, "#ffffff", 4);
                }

                // Check for stage clear
                const breakableRemaining = bricks.some(br => br.type !== 'unbreakable');
                if (!breakableRemaining) {
                    nextStage();
                }
                break; // break brick inner loop per frame per ball
            }
        }
    }

    // 6. Particles Updates (Gravity & Decay fading)
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= p.decay;
        
        if (p.alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    // 7. Floating Texts Updates
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy;
        ft.alpha -= 0.02;
        ft.life--;
        
        if (ft.life <= 0 || ft.alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }
}

// --- Trigger Active Powerups Callback ---
function activatePowerUp(type) {
    sound.playPowerUpCollect();
    let text = "";
    let color = "#ffffff";
    
    switch (type) {
        case 'laser':
            activePowerUps.laser = POWERUP_DURATION;
            text = "LASER CANNON ACTIVE!";
            color = "#ff3333";
            createFloatingText(paddle.x + paddle.width/2, paddle.y - 25, text, color, true);
            break;
            
        case 'multiball':
            text = "MULTIBALL! SPLIT!";
            color = "#9d00ff";
            createFloatingText(paddle.x + paddle.width/2, paddle.y - 25, text, color, true);
            
            // Duplicate current active balls
            const currentBallCount = balls.length;
            if (currentBallCount > 0) {
                for (let k = 0; k < currentBallCount; k++) {
                    const parentBall = balls[k];
                    // Create 2 additional balls diverging at angles
                    createBall(parentBall.x, parentBall.y, Math.atan2(parentBall.vy, parentBall.vx) - 0.4, parentBall.speed);
                    createBall(parentBall.x, parentBall.y, Math.atan2(parentBall.vy, parentBall.vx) + 0.4, parentBall.speed);
                }
            } else {
                // Spawn fresh if balls list is empty
                createBall(paddle.x + paddle.width/2, paddle.y - 12);
            }
            break;
            
        case 'expand':
            activePowerUps.expand = POWERUP_DURATION;
            paddle.width = paddle.expandedWidth;
            text = "PADDLE EXTENDED!";
            color = "#39ff14";
            createFloatingText(paddle.x + paddle.width/2, paddle.y - 25, text, color, true);
            break;
            
        case 'slow':
            activePowerUps.slow = POWERUP_DURATION;
            text = "SLOW MOTION BALLS!";
            color = "#fffb00";
            createFloatingText(paddle.x + paddle.width/2, paddle.y - 25, text, color, true);
            break;
            
        case 'shield':
            activePowerUps.shield = 1; // infinite time, single-use charge
            text = "SAFETY SHIELD GENERATED!";
            color = "#00f0ff";
            createFloatingText(paddle.x + paddle.width/2, paddle.y - 25, text, color, true);
            break;
    }
    
    triggerScreenShake(20, 4.5);
}

// Draw active powerups state bars on the HTML sidebar
function updatePowerUpsUI() {
    const listEl = document.getElementById("activePowerUpsList");
    listEl.innerHTML = "";
    
    if (activePowerUps.laser > 0) {
        createPowerUpUIItem(listEl, "LASER", activePowerUps.laser / POWERUP_DURATION, "active-laser");
    }
    if (activePowerUps.expand > 0) {
        createPowerUpUIItem(listEl, "EXPAND", activePowerUps.expand / POWERUP_DURATION, "active-expand");
    }
    if (activePowerUps.slow > 0) {
        createPowerUpUIItem(listEl, "SLOW-MO", activePowerUps.slow / POWERUP_DURATION, "active-slow");
    }
    if (activePowerUps.shield > 0) {
        createPowerUpUIItem(listEl, "SHIELD", 1.0, "active-shield"); // solid indicator
    }
}

function createPowerUpUIItem(parent, name, percent, className) {
    const item = document.createElement("div");
    item.className = `powerup-item ${className}`;
    
    const nameSpan = document.createElement("span");
    nameSpan.className = "powerup-name";
    nameSpan.innerText = name;
    
    const bar = document.createElement("div");
    bar.className = "powerup-time-bar";
    
    const fill = document.createElement("div");
    fill.className = "powerup-time-fill";
    fill.style.width = `${percent * 100}%`;
    
    bar.appendChild(fill);
    item.appendChild(nameSpan);
    item.appendChild(bar);
    parent.appendChild(item);
}

// Particle helper for paddle bounce visual ripple
function createBounceParticles(x, y, size) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x + (Math.random() * 20 - 10),
            y: y,
            vx: Math.random() * 4 - 2,
            vy: -1.0 - Math.random() * 2,
            size: 2 + Math.random() * 2,
            color: "#ffffff",
            alpha: 0.8,
            decay: 0.03,
            gravity: 0.05
        });
    }
}

// --- RENDER GAME CANVAS VIEW ---
function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    
    // Apply Dynamic Screen Shake Translate Matrix
    if (shakeDuration > 0) {
        const dx = (Math.random() * 2 - 1) * shakeIntensity;
        const dy = (Math.random() * 2 - 1) * shakeIntensity;
        ctx.translate(dx, dy);
        shakeDuration--;
    }

    // 1. Draw Bricks (Neon borders, cracks, unbreakable patterns)
    bricks.forEach(brick => {
        if (brick.type === 'unbreakable') {
            // Draw steel block grid texture
            ctx.fillStyle = "#1e1e24";
            ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
            
            ctx.strokeStyle = "#c0c0c0";
            ctx.lineWidth = 2;
            ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
            
            // Inner steel dot rivets
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(brick.x + 4, brick.y + 4, 3, 3);
            ctx.fillRect(brick.x + brick.width - 7, brick.y + 4, 3, 3);
            ctx.fillRect(brick.x + 4, brick.y + brick.height - 7, 3, 3);
            ctx.fillRect(brick.x + brick.width - 7, brick.y + brick.height - 7, 3, 3);
        } else {
            // Solid or normal neon bricks
            ctx.save();
            ctx.shadowBlur = 12;
            ctx.shadowColor = brick.color;
            ctx.fillStyle = hexToRgba(brick.color, 0.2); // Semi transparent glow fill
            ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
            
            ctx.strokeStyle = brick.color;
            ctx.lineWidth = 2;
            ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
            ctx.restore();
            
            // Draw cracks if solid block durability is damaged
            if (brick.type === 'solid' && brick.strength < brick.maxStrength) {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                if (brick.strength === 2) {
                    // Single crack line
                    ctx.moveTo(brick.x + 8, brick.y + 5);
                    ctx.lineTo(brick.x + brick.width/2, brick.y + brick.height/2);
                    ctx.lineTo(brick.x + brick.width - 15, brick.y + brick.height - 4);
                } else {
                    // Heavy double cracks
                    ctx.moveTo(brick.x + 8, brick.y + 5);
                    ctx.lineTo(brick.x + brick.width/2, brick.y + brick.height/2);
                    ctx.lineTo(brick.x + brick.width - 15, brick.y + brick.height - 4);
                    
                    ctx.moveTo(brick.x + brick.width - 10, brick.y + 6);
                    ctx.lineTo(brick.x + brick.width/3, brick.y + brick.height * 0.7);
                    ctx.lineTo(brick.x + 12, brick.y + brick.height - 6);
                }
                ctx.stroke();
            }
        }
    });

    // 2. Draw Safety Bottom Shield Laser if Active
    if (activePowerUps.shield > 0) {
        ctx.save();
        ctx.strokeStyle = "#00f0ff";
        ctx.lineWidth = 4;
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#00f0ff";
        ctx.beginPath();
        ctx.moveTo(0, canvas.height - 8);
        ctx.lineTo(canvas.width, canvas.height - 8);
        ctx.stroke();
        ctx.restore();
    }

    // 3. Draw Laser Cannons Mounted on the Paddle Sides
    if (activePowerUps.laser > 0) {
        ctx.fillStyle = "#ff3333";
        ctx.fillRect(paddle.x + 4, paddle.y - 8, 8, 8);
        ctx.fillRect(paddle.x + paddle.width - 12, paddle.y - 8, 8, 8);
        
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        ctx.strokeRect(paddle.x + 4, paddle.y - 8, 8, 8);
        ctx.strokeRect(paddle.x + paddle.width - 12, paddle.y - 8, 8, 8);
    }

    // 4. Draw Paddle
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = paddle.glowColor;
    
    // Draw neon paddle frame
    ctx.fillStyle = "rgba(0, 240, 255, 0.25)";
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.restore();
    
    // Retro interior stripe detail
    ctx.fillStyle = "#00f0ff";
    ctx.fillRect(paddle.x + 10, paddle.y + 4, paddle.width - 20, paddle.height - 8);

    // 5. Draw Lasers projectiles
    lasers.forEach(laser => {
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#ff3333";
        ctx.fillStyle = "#ff3333";
        ctx.fillRect(laser.x, laser.y, laser.width, laser.height);
        
        ctx.fillStyle = "#ffffff"; // bright core
        ctx.fillRect(laser.x + 1, laser.y + 2, laser.width - 2, laser.height - 4);
        ctx.restore();
    });

    // 6. Draw Falling Powerup Items (Neon squares with text symbol)
    powerUps.forEach(p => {
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
        
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x - p.size/2, p.y - p.size/2, p.size, p.size);
        
        // Draw centered symbol/letter representing item type
        ctx.fillStyle = "#000000";
        ctx.font = "bold 10px Courier";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        let letter = "P";
        if (p.type === 'laser') letter = "L";
        else if (p.type === 'multiball') letter = "M";
        else if (p.type === 'expand') letter = "E";
        else if (p.type === 'slow') letter = "S";
        else if (p.type === 'shield') letter = "G";
        
        ctx.fillText(letter, p.x, p.y);
        ctx.restore();
    });

    // 7. Draw Balls trails and Balls
    balls.forEach(ball => {
        // Draw trailing path
        ctx.save();
        ball.trail.forEach((pt, index) => {
            const ratio = index / ball.trail.length;
            ctx.fillStyle = hexToRgba(paddle.glowColor, ratio * 0.35);
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, ball.radius * ratio * 0.9, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();

        // Draw active ball
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = paddle.glowColor;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = paddle.glowColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    });

    // 8. Draw Explosive Particles
    particles.forEach(p => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
    });

    // 9. Draw Floating Texts
    floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = ft.alpha;
        ctx.fillStyle = ft.color;
        ctx.shadowBlur = 4;
        ctx.shadowColor = ft.color;
        
        // Use custom cyber font for floaters
        ctx.font = `900 ${10 * ft.scale}px 'Orbitron', sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    });

    ctx.restore(); // Restore translate Matrix
}

// Utility: convert neon hex codes to translucent RGBA
function hexToRgba(hex, alpha) {
    let c;
    if(/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)){
        c= hex.substring(1).split('');
        if(c.length== 3){
            c= [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c= '0x' + c.join('');
        return 'rgba('+[(c>>16)&255, (c>>8)&255, c&255].join(',')+','+alpha+')';
    }
    return hex;
}

// --- Main Engine Loop Tick scheduler ---
let lastTime = 0;
function gameTick(timestamp) {
    if (!lastTime) lastTime = timestamp;
    
    // Smooth DT physics lock (clamp heavy lag spikes)
    let dt = timestamp - lastTime;
    if (dt > 100) dt = 16.66; 
    lastTime = timestamp;
    
    updatePhysics(dt);
    render();
    
    requestAnimationFrame(gameTick);
}

// Boot game engine loop
requestAnimationFrame(gameTick);
