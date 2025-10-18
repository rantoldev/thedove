<template>
  <div class="game-root">
    <!-- HUD / Header -->
    <header class="hud">
      <div class="hud-left">
        <div class="score"><img :src="pillSrc" alt="pill" class="score-icon" /> <strong>{{ score }}</strong></div>
        <div class="sub">Collected pills (High: {{ highScore }})</div>
        <!-- compact name + dove on the left (desktop) -->
        <div class="header-name-wrap">
          <img :src="doveSrc" alt="dove" class="hud-dove-icon" />
          <div v-if="username">
            <div v-if="!editingUsername" class="username-bubble small" @click.prevent="beginEditUsername" style="cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
              <img :src="pillSrc" alt="pill" class="username-pill-icon" />
              <span class="username-text">{{ username }}</span>
            </div>
            <div v-else style="display:flex; gap:8px; align-items:center">
              <input ref="usernameInput" class="username-input" v-model="usernameDraft" @keydown.enter.prevent="saveUsername" />
              <button class="btn save-username" :class="{ saved: usernameSaved }" @click="saveUsername">✔</button>
            </div>
          </div>
          <div v-else>
            <div v-if="!editingUsername" class="username-bubble small placeholder" @click.prevent="beginEditUsername" style="cursor:text; display:inline-flex; align-items:center; gap:8px;">
              <img :src="pillSrc" alt="pill" class="username-pill-icon" />
              <span class="username-text">Set name</span>
            </div>
            <div v-else style="display:flex; gap:8px; align-items:center">
              <input ref="usernameInput" class="username-input" v-model="usernameDraft" @keydown.enter.prevent="saveUsername" />
              <button class="btn save-username" :class="{ saved: usernameSaved }" @click="saveUsername">✔</button>
            </div>
          </div>
        </div>
      </div>


      <div class="hud-center">
        <!-- keep only the live message in the center to avoid header clutter -->
        <div v-if="!showLevelUp" class="hud-center-row" style="display:flex; align-items:center; gap:12px;">
          <div class="center-info" style="display:flex; align-items:center; gap:12px; width:60%; justify-content:center;">
            <div class="message" v-text="message"></div>
          </div>
        </div>
      </div>
      <!-- Wallet button placed between center and right (absolute positioned) -->
      <div class="hud-wallet" style="display:flex; align-items:center; gap:10px;">
        <!-- primary wallet CTA wrapped in anchor so it's clickable and opens in new tab -->
        <a href="https://pump.fun/profile/rantoldev" target="_blank" rel="noopener" class="wallet-link">
          <button class="btn wallet-btn">Dovepill on Pump.fun</button>
        </a>
        <!-- small pill icon placed on the right side of the button; also clickable -->
        <a href="https://pump.fun/profile/rantoldev" target="_blank" rel="noopener" class="wallet-pill-link" aria-label="Open pump.fun profile">
          <img :src="pillSrc" alt="pill" class="wallet-pill-icon" />
        </a>
      </div>
      <!-- Header username input removed; use start-card input or inline edit on the visible bubble -->
      <div class="hud-right" style="display:flex; align-items:center; gap:12px">
        <div class="meter-wrap" title="Progress to goal (1000)">
          <div class="meter" :style="{ width: Math.min(score / 1000, 1) * 100 + '%' }"></div>
          <div class="meter-text"><strong>{{ score }}/1000</strong></div>
        </div>
      </div>
    </header>


    <!-- The Game Canvas -->
    <canvas ref="canvas" class="game-canvas"></canvas>

    <!-- Live score HUD: visible while playing -->
    <div v-if="started && !ended" class="live-score"> 
      <div class="live-score-inner">
        <img :src="pillSrc" alt="pill" class="live-score-icon" />
        <div class="live-score-text"><strong>{{ score }}</strong><span class="live-high"> / {{ highScore }}</span></div>
      </div>
    </div>

    <!-- Bottom helper message (hidden while banner is shown) -->
    <div v-if="!showLevelUp" class="bottom-msg">{{ message }}</div>

    <!-- Immediate crash banner (shows as soon as dove is hit) -->
    <div v-if="gameOver && !ended" class="crash-banner">
      <div class="banner-content">💥 {{ crashText }}</div>
    </div>

    <!-- Start overlay (shows before the game starts) -->
    <div v-if="!started && !ended && !showLevelUp && !showWin" class="start-screen">
      <div class="start-card">
        <h2 class="main-screen-title">THE DOVEPILL Messenger</h2>
        <p class="muted-bold">Use Arrow keys or swipe to move.</p>
        <!-- Username input in welcome box -->
        <div style="margin-bottom: 20px; display:flex; gap:8px; justify-content:center; align-items:center">
          <input class="username-input" v-model="usernameDraft" @keydown.enter.prevent="saveUsername" placeholder="Dovepill — nice to know your name..." />
          <button class="btn save-username" :class="{ saved: usernameSaved }" @click="saveUsername">✔</button>
        </div>
        <div class="wasd-row" aria-hidden="false">
          <div class="wasd-grid" role="presentation">
            <div class="wasd-w wasd-cell">
              <span class="arrow arrow-up" aria-hidden="true">↑</span>
              <kbd>W</kbd>
            </div>
            <div class="wasd-a wasd-cell">
              <span class="arrow arrow-left" aria-hidden="true">←</span>
              <kbd>A</kbd>
            </div>
            <div class="wasd-s wasd-cell">
              <span class="arrow arrow-down" aria-hidden="true">↓</span>
              <kbd>S</kbd>
            </div>
            <div class="wasd-d wasd-cell">
              <span class="arrow arrow-right" aria-hidden="true">→</span>
              <kbd>D</kbd>
            </div>
          </div>

            <!-- Username notification toast -->
            <div v-if="usernameNotification.show" class="username-toast">{{ usernameNotification.text }}</div>
        </div>
        <p class="font-bold mt-10">Collect pills.</p>
        <p class="font-bold mb-5">Avoid arrows.</p>
        <p class="muted-end">Press <b>Space </b> or click Start to begin.</p>
        <div class="controls">
          <button class="btn" @click="startGame">Start</button>
        </div>
      </div>
    </div>

    <!-- Celebration widget (hidden while banner is shown) -->
    <div v-if="celebrate && !showLevelUp" class="celebrate">
      <div class="celebrate-card">🎉 {{ celebrateMessage }} 🎉</div>
    </div>

    <!-- Level up overlay -->
    <div v-if="showLevelUp" class="game-over">
      <div class="game-over-card">
        <div class="game-over-title">{{ levelUpMessage }}</div>
        <div class="game-over-hint">Press Space or click to continue</div>
        <div class="countdown mb-5" v-if="levelUpCountdown !== null">Continue in <strong>{{ levelUpCountdown }}</strong></div>
        <button class="btn" @click="continueToNextLevel">Continue to Level {{ currentLevel + 1 }}</button>
      </div>
    </div>

    <!-- Pause overlay -->
    <div v-if="paused" class="game-over" style="pointer-events:none">
      <div class="game-over-card" style="pointer-events:auto">
        <div class="game-over-title">DOVE IS TAKING A BREAK</div>
        <div class="game-over-sub" style="font-weight:800;">Dove is resting — press Space or click Continue to resume</div>
        <div class="game-over-hint">Press Space to continue</div>
        <button class="btn" @click="togglePause">Continue</button>
      </div>
    </div>

    <!-- Large Game Over overlay when the dove has fallen -->
    <div v-if="ended" class="game-over">
      <div class="game-over-card">
        <div class="game-over-title">GAME OVER</div>
        <div class="game-over-sub">{{ levelLoss ? 'You lost the levels, try again from level 1' : 'You failed this time' }}</div>
        <div class="game-over-score" v-if="lastScore !== null">{{ lastScore }} pills</div>
        <div class="game-over-hint">Press Space or click to try again</div>
        <button class="btn" @click="restartGame">Try again</button>
      </div>
    </div>

  <!-- Win overlay when the player reaches 1000 pills (level 100) -->
  <div v-if="showWin" class="game-over">
      <div class="game-over-card">
        <div class="game-over-title">YOU WON!</div>
        <div class="game-over-sub">The dove brought you luck — you collected all the pills!</div>
        <div class="game-over-hint">Press Space or click to play again from Level 1</div>
        <button class="btn" @click="restartGame">Play again</button>
      </div>
    </div>
    <!-- Transient level banner -->
    <div v-if="levelBanner" class="level-banner">
      <div class="level-banner-card">{{ levelBannerMessage }}</div>
    </div>
    <!-- Footer: persistent small bar with mute control -->
    <footer class="game-footer">
      <div class="footer-left"> -dev: <a class="footer-link" href="https://pump.fun/profile/rantoldev" target="_blank" rel="noopener">pump.fun/rantoldev</a></div>
      <div class="footer-right">
        <button class="btn small pause-btn" @click="togglePause" aria-label="Toggle pause">
          <span v-if="paused">▶️</span>
          <span v-else>⏸️</span>
        </button>
        <button class="btn small mute-btn" @click="toggleMute" aria-label="Toggle sound">
          <span v-if="muted">🔇</span>
          <span v-else>🔊</span>
        </button>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import doveSrc from '../assets/dove.png'
import pillSrc from '../assets/pumpill.png'
import pillOrangeSrc from '../assets/pumpill-orange.png'
import pillRedSrc from '../assets/pumpill-red.png'
import pillBlueSrc from '../assets/pumpill-blue.png'
import pillProSrc from '../assets/pumpill-pro.png'
import collectSound from '../assets/collect.mp3'
import hitSound from '../assets/hit.mp3'
import levelUpSound from '../assets/levelup.mp3'

const canvas = ref(null)
const score = ref(0)
const highScore = ref(Number(localStorage.getItem('highScore') || 0))
const message = ref("Fly high, messenger!")
const lastScore = ref(0)
const gameOver = ref(false)
const crashText = ref('')

const funnyMessages = [
  "Pill delivered! +1 to your rep.",
  "Dove says: 'No arrows, please — I'm on a diet.'",
  "Collected! Your score smells like fresh bread.",
  "Arrow incoming! But first, one more Pill...",
  "Nice! That pill was sponsored by pump.fun community vibes.",
  "Dove status: caffeinated and delivering — +1 morale!",
  "Score boost! You've got the wind at your back 💨"
]

let ctx, dove, envelopes, obstacles, gameLoop, keys = {}
let clouds = []
let stars = []
let particles = []
let levelUpTimer = null
let levelUpCountdownInterval = null
const levelUpCountdown = ref(3)
let frameCount = 0
let heldLetters = []
let fallingLetters = []
let lastHeldVariant = null
let scenery = []
const groundHeight = 110
const GRAVITY = 0.6
let stopShooting = false
let hitTime = 0
const celebrate = ref(false)
const celebrateMessage = ref('')
const doveImage = new Image()
doveImage.src = doveSrc
let doveReady = false
doveImage.onload = () => (doveReady = true)

// prepare variant images so each envelope can use a different sprite
const pillImages = {
  base: { src: pillSrc, img: new Image(), ready: false },
  orange: { src: pillOrangeSrc, img: new Image(), ready: false },
  red: { src: pillRedSrc, img: new Image(), ready: false },
  blue: { src: pillBlueSrc, img: new Image(), ready: false },
  pro: { src: pillProSrc, img: new Image(), ready: false }
}
Object.keys(pillImages).forEach(k => {
  const slot = pillImages[k]
  slot.img.src = slot.src
  slot.img.onload = () => (slot.ready = true)
})
let fallingSequence = false
let endTimeout = null
const ended = ref(false)
const started = ref(false)
const showLevelUp = ref(false)
const levelUpMessage = ref('')
const currentLevel = ref(1)
// speed tuning: how much each level increases speed (small value => gentle increase)
// Raised slightly so levels are more challenging but still fair.
const LEVEL_SPEED_INCREMENT = 0.28 // ~28% speed increase per level (more aggressive)
// Dove speed base and per-level increase (keeps player control scaling with level)
const BASE_DOVE_SPEED = 4.9
const DOVE_SPEED_INCREMENT = 0.055 // ~5.5% extra dove speed per level
// Envelope / obstacle base speeds and spawn frequency tuning to make early levels more active
const BASE_ENVELOPE_SPEED = 4.0
const BASE_ENV_PERIOD = 70
const BASE_OBS_PERIOD = 100
const MIN_ENV_PERIOD = 20
const MIN_OBS_PERIOD = 30
// Header height in pixels — avoid spawning objects inside this area
const HEADER_HEIGHT = 72
const showWin = ref(false)
const levelBanner = ref(false)
const levelBannerMessage = ref('')
// Night mode enabled by default
const nightMode = ref(true)
const sounds = {
  collect: new Audio(collectSound),
  hit: new Audio(hitSound),
  levelUp: new Audio(levelUpSound)
}
const muted = ref(false)
const paused = ref(false)

// Username / nickname support
const username = ref(localStorage.getItem('dovepill_username') || '')
const usernameSaved = ref(!!localStorage.getItem('dovepill_username'))
const usernameDraft = ref(username.value)
let usernameNotifTimer = null
const usernameNotification = ref({ show: false, text: '' })
const editingUsername = ref(false)
const usernameInput = ref(null)

function beginEditUsername() {
  // If the game is running, pause it so user can edit safely
  if (started.value && !paused.value) paused.value = true
  editingUsername.value = true
  usernameDraft.value = username.value || ''
  nextTick(() => {
    if (usernameInput.value && usernameInput.value.focus) usernameInput.value.focus()
  })
}

function saveUsername() {
  let v = (usernameDraft.value || '').trim()
  // enforce max length of 15 characters
  if (v.length > 15) v = v.slice(0, 15)
  if (v) {
    username.value = v
    usernameSaved.value = true
    localStorage.setItem('dovepill_username', v)
    usernameNotification.value.text = `Name updated: ${v}`
  } else {
    // clear
    username.value = ''
    usernameSaved.value = false
    localStorage.removeItem('dovepill_username')
    usernameNotification.value.text = `Name cleared`
  }
  // show transient notification for 2s with animation
  usernameNotification.value.show = true
  if (usernameNotifTimer) clearTimeout(usernameNotifTimer)
  usernameNotifTimer = setTimeout(() => {
    usernameNotification.value.show = false
    usernameNotifTimer = null
  }, 2000)
  // exit editing mode after save
  editingUsername.value = false
}

function setMuted(v) {
  muted.value = v
  Object.values(sounds).forEach(a => { if (a && typeof a.muted !== 'undefined') a.muted = !!v })
}

function toggleMute() {
  setMuted(!muted.value)
}
const levelLoss = ref(false)

function continueToNextLevel() {
  showLevelUp.value = false
  if (levelUpTimer) { clearTimeout(levelUpTimer); levelUpTimer = null }
  if (levelUpCountdownInterval) { clearInterval(levelUpCountdownInterval); levelUpCountdownInterval = null }
  levelUpCountdown.value = 3
  // advance level, but cap at 100
  if (currentLevel.value < 100) {
    currentLevel.value++
    // preserve score explicitly across the reset to avoid race conditions
    const preservedScore = score.value
    resetGame(ctx.canvas.width, ctx.canvas.height, true)
    score.value = preservedScore
    started.value = true
    frameCount = 0
    sounds.levelUp.play()
    // show a small transient level banner
    levelBannerMessage.value = `LEVEL ${currentLevel.value}`
    levelBanner.value = true
    setTimeout(() => (levelBanner.value = false), 1500)
    // ensure only one RAF loop is active
    if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null }
    loop()
  } else {
    // reached level 100 — show win
    showWin.value = true
    started.value = false
    stopShooting = true
    sounds.levelUp.play()
  }
}

function togglePause() {
  // Only allow pausing while game is started and not ended or showing overlays
  if (!started.value || ended.value || showLevelUp.value || showWin.value) return
  paused.value = !paused.value
  // When entering pause, immediately stop motion and clear directional keys so
  // the dove and obstacles don't carry velocity into the paused state.
  if (paused.value) {
    if (dove) { dove.vx = 0; dove.vy = 0 }
    keys['ArrowUp'] = keys['ArrowDown'] = keys['ArrowLeft'] = keys['ArrowRight'] = false
    keys['w'] = keys['W'] = keys['s'] = keys['S'] = keys['a'] = keys['A'] = keys['d'] = keys['D'] = false
  }
  if (!paused.value) {
    // resume: make sure loop runs
    if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null }
    loop()
  }
}

function startGame() {
  // don't start a fresh game if we're on a level-up, win, or ended overlay
  if (started.value) return
  if (showLevelUp.value || showWin.value || ended.value) return
  // ensure only one RAF loop is active
  if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null }
  started.value = true
  resetGame(ctx.canvas.width, ctx.canvas.height)
  frameCount = 0
  loop()
}

function resetGame(width, height, keepScore = false) {
  // dove speed scales slightly with current level so the player keeps pace
  const doveSpeed = BASE_DOVE_SPEED * (1 + (currentLevel.value - 1) * DOVE_SPEED_INCREMENT)
  dove = { x: 120, y: height / 2, size: 64, speed: doveSpeed, vy: 0, vx: 0 }
  envelopes = []
  obstacles = []
  particles = []
  if (!keepScore) {
    score.value = 0
    currentLevel.value = 1
  }
  message.value = "Collect PumpPills, Dove!"
  heldLetters = []
  fallingLetters = []
  scenery = []
  for (let i = 0; i < 6; i++) {
    scenery.push({
      x: i * (width / 3) + Math.random() * 200,
      y: height - groundHeight + (Math.random() * 40 - 10),
      scale: 0.6 + Math.random() * 1.0,
      speed: 0.6 + Math.random() * 1.2,
      color: nightMode.value ? (Math.random() > 0.5 ? '#21314a' : '#0f2438') : (Math.random() > 0.5 ? '#ffffff' : '#6b4f3a')
    })
  }
  clouds = []
  for (let i = 0; i < 6; i++) {
    clouds.push({
      x: Math.random() * width,
      y: Math.random() * (height * 0.5),
      scale: 0.6 + Math.random() * 0.9,
      speed: 0.2 + Math.random() * 0.6,
      wobble: Math.random() * Math.PI * 2
    })
  }
  // generate subtle stars for night mode
  stars = []
  if (nightMode.value) {
    const starCount = Math.floor(60 + Math.random() * 40)
    for (let i = 0; i < starCount; i++) {
      stars.push({ x: Math.random() * width, y: Math.random() * (height * 0.55), r: Math.random() * 1.6, a: 0.6 + Math.random() * 0.4 })
    }
  }
  // Clear win flag when starting a fresh reset
  if (!keepScore) showWin.value = false
  // Reset global states
  stopShooting = false
  fallingSequence = false
}

function spawnEnvelope(width, height) {
  const minY = HEADER_HEIGHT + 8
  const maxY = Math.max(minY + 40, height - groundHeight - 40)
  const y = minY + Math.random() * (maxY - minY)
  // choose variant according to current score thresholds
  const chooseVariant = () => {
    const s = score.value || 0
    if (s < 20) return 'base'
    if (s < 40) return 'orange'
    if (s < 60) return 'red'
    if (s < 80) return 'blue'
    if (s < 90) return 'pro'
    // s >= 90: choose random among all variants
    const keys = Object.keys(pillImages)
    return keys[Math.floor(Math.random() * keys.length)]
  }

  // For endgame (score 90-99) spawn small clusters of different pills so the
  // dove can chase multiple variants. Otherwise spawn a single envelope.
  if (score.value >= 90 && score.value < 100) {
    const cluster = 3 + Math.floor(Math.random() * 3) // 3..5
    for (let i = 0; i < cluster; i++) {
      const vy = 0
      const vxOffset = i * 18
      envelopes.push({
        x: width + 20 + vxOffset,
        y: Math.min(maxY, Math.max(minY, y + (Math.random() - 0.5) * 120)),
        size: 30,
        collected: false,
        vy,
        variant: chooseVariant(),
        img: null
      })
    }
  } else {
    const variant = chooseVariant()
    envelopes.push({ x: width + 20, y, size: 30, collected: false, vy: 0, variant, img: null })
  }
}

function spawnObstacle(width, height) {
  const baseSpeed = 4.5 + Math.random() * 3.5 // Base speed for obstacles
  const bias = Math.random()
  const topMin = HEADER_HEIGHT + 30
  const topMax = Math.max(topMin + 20, height * 0.4)
  const bottomMin = Math.min(height - groundHeight - 80, height * 0.55)
  const bottomMax = Math.max(bottomMin + 20, height - groundHeight - 20)
  const y = (bias < 0.45)
    ? topMin + Math.random() * (topMax - topMin)
    : bottomMin + Math.random() * (bottomMax - bottomMin)
  obstacles.push({
    x: width + 40,
    y,
    size: 18 + Math.random() * 12,
    vx: -baseSpeed, // Reset to base speed
    vy: (Math.random() - 0.5) * 0.6,
    phase: Math.random() * Math.PI * 2,
    type: 'arrow'
  })
}

function spawnParticles(x, y, count = 5) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      life: 30,
      size: 4 + Math.random() * 4
    })
  }
}

function drawDove(ctx) {
  if (doveReady) {
    const tilt = gameOver.value ? Math.min(1.6, dove.vy * 0.08) : Math.max(-0.4, Math.min(0.4, dove.vy * 0.05))
    ctx.save()
    ctx.translate(dove.x, dove.y)
    ctx.rotate(tilt)
    ctx.drawImage(doveImage, -dove.size / 2, -dove.size / 2, dove.size, dove.size)
    ctx.restore()
  } else {
    ctx.fillStyle = "white"
    ctx.beginPath()
    ctx.arc(dove.x, dove.y, dove.size / 2, 0, Math.PI * 2)
    ctx.fill()
  }
  heldLetters.forEach(h => {
    // Pass the whole held object so drawHeldEnvelope can read the variant
    drawHeldEnvelope(ctx, dove.x + h.dx, dove.y + h.dy, h)
  })
}

function drawEnvelope(ctx, env) {
  const variant = env.variant || 'base'
  const slot = pillImages[variant]
  if (slot && slot.ready) {
    ctx.drawImage(slot.img, env.x, env.y, env.size, env.size)
  } else {
    ctx.save()
    ctx.fillStyle = "#FFC857"
    ctx.fillRect(env.x, env.y, env.size, env.size)
    ctx.restore()
  }
}

function drawObstacle(ctx, obs) {
  ctx.save()
  ctx.translate(obs.x, obs.y)
  const angle = Math.atan2(obs.vy || 0, obs.vx || -1)
  ctx.rotate(angle)
  ctx.fillStyle = '#6b4f3a'
  ctx.fillRect(-obs.size * 0.8, -obs.size * 0.12, obs.size * 1.4, obs.size * 0.24)
  ctx.beginPath()
  ctx.fillStyle = '#222'
  ctx.moveTo(obs.size * 0.8, 0)
  ctx.lineTo(obs.size * 0.2, -obs.size * 0.35)
  ctx.lineTo(obs.size * 0.2, obs.size * 0.35)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.fillStyle = '#d1c4a6'
  ctx.moveTo(-obs.size * 0.8, 0)
  ctx.lineTo(-obs.size * 1.2, -obs.size * 0.28)
  ctx.lineTo(-obs.size * 1.2, obs.size * 0.28)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawScenery(ctx, s) {
  ctx.save()
  const h = 120 * s.scale
  ctx.fillStyle = '#6b8cff'
  ctx.beginPath()
  ctx.moveTo(s.x - 80 * s.scale, ctx.canvas.height - groundHeight)
  ctx.lineTo(s.x + 0 * s.scale, ctx.canvas.height - groundHeight - h)
  ctx.lineTo(s.x + 80 * s.scale, ctx.canvas.height - groundHeight)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = s.color || '#fff'
  ctx.fillRect(s.x - 20, ctx.canvas.height - groundHeight - 28, 28, 18)
  ctx.fillStyle = s.color === '#ffffff' ? '#b57f52' : '#ffffff'
  ctx.fillRect(s.x + 6, ctx.canvas.height - groundHeight - 20, 18, 12)
  ctx.restore()
}

function drawHeldEnvelope(ctx, x, y, size = 18) {
  // Accept either (x,y,size) or (x,y,object) where object contains size and variant
  let variant
  let s = typeof size === 'object' ? (size.size || 18) : size
  if (typeof size === 'object' && size.variant) variant = size.variant
  // if a variant is provided on the held object, prefer that
  const usedVariant = variant || 'base'
  const slot = pillImages[usedVariant]
  ctx.save()
  if (slot && slot.ready) {
    ctx.drawImage(slot.img, x - s/2, y - s/2, s, s)
  } else {
    ctx.fillStyle = '#FFC857'
    ctx.fillRect(x - s/2, y - s/2, s, s)
  }
  ctx.restore()
}

function drawCloud(ctx, c) {
  ctx.save()
  ctx.globalAlpha = nightMode.value ? 0.25 : 0.9
  ctx.fillStyle = nightMode.value ? 'rgba(220,230,255,0.12)' : 'white'
  ctx.beginPath()
  const w = 120 * c.scale
  ctx.ellipse(c.x, c.y, w * 0.45, w * 0.28, 0, 0, Math.PI * 2)
  ctx.ellipse(c.x + w * 0.32, c.y - w * 0.12, w * 0.36, w * 0.24, 0, 0, Math.PI * 2)
  ctx.ellipse(c.x - w * 0.32, c.y - w * 0.08, w * 0.34, w * 0.22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function update(width, height) {
  // If paused, skip any state updates (freeze game). Still allow rendering so the
  // pause overlay and canvas remain visible. Inputs should be ignored while paused.
  if (paused.value) {
    return
  }

  if (!gameOver.value) {
    if (keys["ArrowUp"] || keys["w"] || keys["W"]) dove.vy = -dove.speed
    else if (keys["ArrowDown"] || keys["s"] || keys["S"]) dove.vy = dove.speed
    else dove.vy = 0

    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) dove.vx = -dove.speed
    else if (keys["ArrowRight"] || keys["d"] || keys["D"]) dove.vx = dove.speed
    else dove.vx = 0
  }

  dove.y += dove.vy
  dove.x += dove.vx

  // Clamp to top (below header) and sides, but no bottom clamp to allow ground crash
  const topClamp = 72 + dove.size / 2 + 10
  dove.y = Math.max(topClamp, dove.y)
  dove.x = Math.max(dove.size / 2 + 10, Math.min(width - dove.size / 2 - 10, dove.x))

  // envelopes are moved below using the level speed factor (avoid double-moving)
  if (gameOver.value) {
    dove.vx = 0
    dove.vy += GRAVITY
  }

  // compute a mild speed factor per level so level 1 feels "normal" and each level
  // gets slightly faster up to level 100.
  const speedFactor = 1 + (currentLevel.value - 1) * LEVEL_SPEED_INCREMENT

  // Move envelopes and obstacles using the same speed factor
  envelopes.forEach(env => env.x -= BASE_ENVELOPE_SPEED * speedFactor)
  obstacles.forEach(obs => {
    obs.x += (obs.vx || -4) * speedFactor
    if (currentLevel.value >= 2) {
      // a gentle wobble for higher levels
      const wobble = Math.sin(frameCount * 0.12 + (obs.phase || 0)) * (0.9 + Math.sin(frameCount * 0.01 + (obs.phase || 0)))
      obs.y += wobble
    } else {
      obs.y += (obs.vy || 0) * speedFactor
    }
  })

  envelopes = envelopes.filter(env => env.x > -env.size && !env.collected)
  obstacles = obstacles.filter(obs => obs.x > -obs.size)

  clouds.forEach(c => {
    c.x -= c.speed
    c.wobble += 0.01
    c.y += Math.sin(c.wobble) * 0.2
    if (c.x < -200) c.x = width + Math.random() * 300
  })

  scenery.forEach(s => {
    s.x -= s.speed * 0.6
    if (s.x < -300) s.x = width + Math.random() * 300
  })

  particles.forEach(p => {
    p.x += p.vx
    p.y += p.vy
    p.life--
  })
  particles = particles.filter(p => p.life > 0)

  envelopes.forEach(env => {
    const dx = dove.x - env.x
    const dy = dove.y - env.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < dove.size / 2 + env.size / 2 && !env.collected) {
      env.collected = true
      score.value++
      // spawn normal collection particles at the envelope
      spawnParticles(env.x, env.y)
      sounds.collect.play()
      message.value = funnyMessages[Math.floor(Math.random() * funnyMessages.length)]
      // Attach the pill to the dove's foot area (offset relative to dove size)
      const variant = env.variant || 'base'
      const footDx = 0.22 * dove.size
      const footDy = 0.45 * dove.size
  // Only keep the most recently collected pill attached to the dove's feet
  heldLetters = [{ dx: footDx, dy: footDy, size: 18, variant }]
      // If the variant differs from the last held, spawn a sparkle burst
      if (lastHeldVariant !== variant) {
        lastHeldVariant = variant
        for (let i = 0; i < 12; i++) {
          particles.push({ x: dove.x + footDx, y: dove.y + footDy, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 40 + Math.random() * 20, size: 2 + Math.random() * 6, color: '#ffd27f' })
        }
      }
      // Level reached: instead of pausing with a large overlay, increment level
      // and show a small transient celebration message + banner while the
      // game keeps running.
      if (score.value % 10 === 0 && score.value / 10 === currentLevel.value && currentLevel.value < 100) {
            // advance level immediately without stopping the loop
            currentLevel.value++
            // transient celebration (same as milestone behavior)
            celebrate.value = true
            celebrateMessage.value = `Milestone reached: ${score.value} pills!`
            setTimeout(() => (celebrate.value = false), 3000)
            // small transient level banner
            levelBannerMessage.value = `LEVEL ${currentLevel.value}`
            levelBanner.value = true
            setTimeout(() => (levelBanner.value = false), 1500)
      }
      if (score.value >= 1000) {
        // When player reaches 1000 pills (level 100), show a special win/banner
        currentLevel.value = 1000
        celebrate.value = false
        showWin.value = true
        started.value = false
        stopShooting = true
        levelUpMessage.value = `THE DOVE BROUGHT YOU LUCK!`
        celebrateMessage.value = `You collected ${score.value} pills — the dove delivered!`
        sounds.levelUp.play()
      } else if (score.value % 10 === 0) {
        celebrate.value = true
        celebrateMessage.value = `Milestone reached: ${score.value} pills!`
        setTimeout(() => (celebrate.value = false), 3000)
      }
    }
  })

  obstacles.forEach(obs => {
    const dx = dove.x - obs.x
    const dy = dove.y - obs.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < dove.size / 2 + obs.size / 2) {
      if (!gameOver.value) {
        gameOver.value = true
        crashText.value = "Your pigeon was hit."
        sounds.hit.play()
        obs.stuck = true
        obs.vx = 0
        heldLetters.forEach(h => {
          fallingLetters.push({ x: dove.x + h.dx, y: dove.y + h.dy, vy: 0, size: h.size, variant: h.variant || 'base' })
        })
        heldLetters = []
        envelopes.forEach(e => { if (!e.collected) e.vy = 3 + Math.random() * 2 })
        obstacles.forEach(o => { if (!o.stuck) { o.vx *= 0.1; o.vy = 3 + Math.random() * 2 } })
        stopShooting = true
        dove.vy = 18
        if (endTimeout) clearTimeout(endTimeout)
        endTimeout = setTimeout(() => {
          lastScore.value = score.value
          ended.value = true
          updateHighScore()
          if (currentLevel.value > 1) {
            levelLoss.value = true
          }
          score.value = 0
          currentLevel.value = 1
          resetGame(ctx.canvas.width, ctx.canvas.height, false)
          started.value = false
        }, 100)
      }
    }
  })

  fallingLetters.forEach(f => {
    f.vy += GRAVITY
    f.y += f.vy
    if (f.y > height - groundHeight - 6) {
      f.y = height - groundHeight - 6
      f.vy = 0
    }
  })

  // Ground check
  if (dove.y + dove.size / 2 >= height - groundHeight) {
    dove.y = height - groundHeight - dove.size / 2
    dove.vy = 0
    if (gameOver.value) {
      stopShooting = true
      obstacles.forEach(o => { o.vx = 0; o.vy = 0 })
      fallingLetters.forEach(f => { if (!f.vy) f.vy = 4 })
      envelopes.forEach(e => { if (!e.vy) e.vy = 3 })
    } else {
      // Trigger game over for ground crash
      gameOver.value = true
      crashText.value = 'You crashed into the ground!'
      sounds.hit.play()
      heldLetters.forEach(h => {
        fallingLetters.push({ x: dove.x + h.dx, y: dove.y + h.dy, vy: 0, size: h.size })
      })
      heldLetters = []
      envelopes.forEach(e => { if (!e.collected) e.vy = 3 + Math.random() * 2 })
      obstacles.forEach(o => { o.vx *= 0.1; o.vy = 3 + Math.random() * 2 })
      stopShooting = true
      if (endTimeout) clearTimeout(endTimeout)
      endTimeout = setTimeout(() => {
        lastScore.value = score.value
        ended.value = true
        updateHighScore()
        if (currentLevel.value > 1) {
          levelLoss.value = true
        }
        score.value = 0
        currentLevel.value = 1
        resetGame(ctx.canvas.width, ctx.canvas.height, false)
        started.value = false
      }, 100)
    }
  }

  if (fallingSequence) {
    obstacles.forEach(o => { o.vy += GRAVITY; o.y += o.vy })
    envelopes.forEach(e => { if (!e.collected) { e.vy = (e.vy || 0) + GRAVITY; e.y += e.vy } })
    fallingLetters.forEach(f => { f.vy += GRAVITY; f.y += f.vy })
  }
}

function updateHighScore() {
  if (score.value > highScore.value) {
    highScore.value = score.value
    localStorage.setItem('highScore', String(highScore.value))
  }
}

function render(width, height) {
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  if (nightMode.value) {
    sky.addColorStop(0, '#08122a')
    sky.addColorStop(1, '#12243a')
  } else {
    sky.addColorStop(0, '#8ED0FF')
    sky.addColorStop(1, '#60AFFF')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // draw stars in night mode
  if (nightMode.value) {
    stars.forEach(s => {
      ctx.fillStyle = `rgba(255,255,255,${s.a})`
      ctx.beginPath()
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  ctx.fillStyle = "rgba(255,255,255,0.02)"
  ctx.fillRect(0, height * 0.7, width, height * 0.3)

  clouds.forEach(c => drawCloud(ctx, c))

  scenery.forEach(s => drawScenery(ctx, s))
  // darker, less green ground at night
  ctx.fillStyle = nightMode.value ? '#0b2437' : '#55d292'
  ctx.fillRect(0, height - groundHeight, width, groundHeight)

  envelopes.forEach(env => drawEnvelope(ctx, env))
  obstacles.forEach(obs => drawObstacle(ctx, obs))
  fallingLetters.forEach(f => drawHeldEnvelope(ctx, f.x, f.y, f.size))
  particles.forEach(p => {
    ctx.fillStyle = 'rgba(255, 204, 0, 0.8)'
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
    ctx.fill()
  })
  drawDove(ctx)
}

function loop() {
  if (!ctx || !ctx.canvas) return
  if (!started.value) { gameLoop = requestAnimationFrame(loop); return }
  // When paused we still call requestAnimationFrame to re-render overlays, but
  // we do not advance frameCount or perform spawns/updates.
  if (paused.value) {
    render(ctx.canvas.width, ctx.canvas.height)
    gameLoop = requestAnimationFrame(loop)
    return
  }
  frameCount++
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  const speedFactor = 1 + (currentLevel.value - 1) * LEVEL_SPEED_INCREMENT
  // spawn periods: as speed increases, periods shorten gently
  const envPeriod = Math.max(MIN_ENV_PERIOD, Math.floor(BASE_ENV_PERIOD / speedFactor))
  const obsPeriod = Math.max(MIN_OBS_PERIOD, Math.floor(BASE_OBS_PERIOD / speedFactor))
  if (frameCount % envPeriod === 0) spawnEnvelope(w, h)
  if (!stopShooting && frameCount % obsPeriod === 0) spawnObstacle(w, h)

  update(w, h)
  render(w, h)
  gameLoop = requestAnimationFrame(loop)
}

onMounted(() => {
  const c = canvas.value
  ctx = c.getContext("2d")

  function resize() {
    c.width = window.innerWidth
    c.height = window.innerHeight
    if (dove) {
      dove.y = Math.max(dove.size / 2 + 10, Math.min(c.height - dove.size / 2 - 10, dove.y))
      dove.x = Math.max(dove.size / 2 + 10, Math.min(c.width - dove.size / 2 - 10, dove.x))
    }
    clouds.forEach(c => {
      c.x = Math.random() * c.width
      c.y = Math.random() * (c.height * 0.5)
    })
    scenery.forEach(s => {
      s.x = Math.random() * c.width
      s.y = c.height - groundHeight + (Math.random() * 40 - 10)
    })
  }

  resize()
  window.addEventListener('resize', resize)

  resetGame(c.width, c.height)
  render(c.width, c.height)

  const onKeyDown = (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault()
    }
    if (e.key === 'w' || e.key === 'W') keys['ArrowUp'] = true
    if (e.key === 's' || e.key === 'S') keys['ArrowDown'] = true
    if (e.key === 'a' || e.key === 'A') keys['ArrowLeft'] = true
    if (e.key === 'd' || e.key === 'D') keys['ArrowRight'] = true
    if (e.key === 'r' || e.key === 'R') {
      if (gameOver.value || ended.value) restartGame()
    }
    if (e.code === 'Space') {
      e.preventDefault()
      e.stopPropagation()
      // Prioritize overlays: level-up, win, and game over should handle Space
      if (showLevelUp.value) { continueToNextLevel(); return }
      if (showWin.value) { restartGame(); return }
      if (ended.value) { restartGame(); return }
      // If started and not paused, toggle pause; if paused, resume
      if (started.value) { togglePause(); return }
      // Otherwise, start the game if not started
      if (!started.value) startGame()
    }
    keys[e.key] = true
  }
  const onKeyUp = (e) => {
    // Mirror mapping from onKeyDown: when WASD are released, also clear Arrow flags
    if (e.key === 'w' || e.key === 'W') keys['ArrowUp'] = false
    if (e.key === 's' || e.key === 'S') keys['ArrowDown'] = false
    if (e.key === 'a' || e.key === 'A') keys['ArrowLeft'] = false
    if (e.key === 'd' || e.key === 'D') keys['ArrowRight'] = false
    keys[e.key] = false
  }

  // pointer events for touch and mouse to support mobile tap/drag movement
  let pointerActive = false
  let activePointerId = null
  const onPointerDown = (e) => {
    // keep UI interactions (clicking username) allowed
    if (paused.value) return
    pointerActive = true
    activePointerId = e.pointerId
    const rect = canvas.value.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    dove.vx = (px - dove.x) * 0.08
    dove.vy = (py - dove.y) * 0.08
  }
  const onPointerMove = (e) => {
    if (!pointerActive || e.pointerId !== activePointerId) return
    if (paused.value) return
    const rect = canvas.value.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    dove.vx = (px - dove.x) * 0.08
    dove.vy = (py - dove.y) * 0.08
  }
  const onPointerUp = (e) => {
    if (e.pointerId !== activePointerId) return
    pointerActive = false
    activePointerId = null
    // gently stop dove movement
    dove.vx *= 0.2
    dove.vy *= 0.2
  }

  window.addEventListener("keydown", onKeyDown)
  window.addEventListener("keyup", onKeyUp)
  canvas.value.addEventListener('pointerdown', onPointerDown, { passive: false })
  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp, { passive: false })
  frameCount = 0
  loop()

  onBeforeUnmount(() => {
    cancelAnimationFrame(gameLoop)
  window.removeEventListener("keydown", onKeyDown)
  window.removeEventListener("keyup", onKeyUp)
  window.removeEventListener("resize", resize)
  canvas.value.removeEventListener('pointerdown', onPointerDown)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
      if (levelUpTimer) { clearTimeout(levelUpTimer); levelUpTimer = null }
  })
})

function restartGame() {
  if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null }
  // Explicitly reset level and score to ensure Level 1 speeds
  currentLevel.value = 1
  score.value = 0
  resetGame(ctx.canvas.width, ctx.canvas.height, false)
  frameCount = 0
  gameOver.value = false
  crashText.value = ''
  keys = {}
  fallingSequence = false
  ended.value = false
  celebrate.value = false
  celebrateMessage.value = ''
  levelLoss.value = false
  stopShooting = false
  showWin.value = false
  if (endTimeout) { clearTimeout(endTimeout); endTimeout = null }
  // Clear any residual velocities
  obstacles = []
  envelopes = []
  fallingLetters = []
  updateHighScore()
  // Start the game immediately, like initial start
  started.value = true
  loop()
}
</script>

<style scoped>
.game-root {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif;
  color: white;
}


.font-bold { font-weight: 800 }
.hud {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  backdrop-filter: blur(4px) saturate(1.1);
  background: linear-gradient(90deg, rgba(255,255,255,0.04), rgba(0,0,0,0.04));
  z-index: 40;
}

.hud-left { display:flex; flex-direction:row; align-items:center; gap:10px; }
.hud-left { flex-wrap: nowrap }
.hud { white-space: nowrap }
.hud-logo { width:48px; height:48px; object-fit:contain; margin-bottom:6px }
.score { font-size: 20px; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; white-space:nowrap }
.score-icon { width:20px; height:20px; display:block }
.sub { font-size: 12px; opacity: 0.85; margin: 0 }
.hud-center { flex:1; text-align:center; display:flex; margin-left:50px; flex-direction:column; align-items:center; justify-content:center }
.hud-logo.center { width:56px; height:56px; margin-bottom:6px }
.message { font-weight:700; font-size:16px }
.hud-right { width:160px; display:flex; align-items:center; justify-content:flex-end }

/* make username bubble larger on desktop and provide horizontal padding */
.username-bubble.small { padding:8px 12px; min-width:180px; margin-right:12px }
.username-text { display:inline-block; color:#ffd27f; max-width:420px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; vertical-align:middle; padding:0 8px }

/* widen meter on desktop to avoid overlap */
.meter-wrap { position:relative; width:220px; }
.meter-text { position:absolute; right:6px; top:50%; transform: translateY(-50%); font-size:12px; color:#fff; pointer-events:none; white-space:nowrap }

.hud-wallet { display:flex; align-items:center; gap:10px }
.wallet-link, .wallet-pill-link { display:inline-flex; align-items:center; text-decoration:none }
.wallet-pill-icon { width:18px; height:18px; display:block }
.wallet-btn { background: rgba(85,210,146,0.8); color: white; border: none; padding:6px 12px; border-radius:8px; font-weight:900 }

.meter-wrap { position:relative; width:120px; }
.meter { height:12px; background:linear-gradient(90deg,#ffd27f,#ffb347); border-radius:999px }
.meter-text { position:absolute; right:6px; top:-10%; transform: translateY(6px); font-size:12px; color:#fff; pointer-events:none }
.meter-wrap { min-height: 28px }

.game-canvas { display:block; width:100vw; height:100vh; touch-action: none; }
.bottom-msg { position:absolute; left:18px; bottom:18px; background:rgba(255,255,255,0.85); color:#000; padding:8px 12px; border-radius:10px; font-weight:700 }

/* Live score HUD */
.live-score { position: absolute; left: 12px; top: 12px; z-index: 70 }
.live-score-inner { display:inline-flex; align-items:center; gap:8px; background: rgba(0,0,0,0.6); padding:6px 8px; border-radius:999px; border:1px solid rgba(255,255,255,0.04) }
.live-score-icon { width:18px; height:18px }
.live-score-text { color:#ffd27f; font-weight:900; font-size:16px }
.live-high { color:#fff; font-weight:600; margin-left:6px; font-size:12px; opacity:0.9 }
@media (max-width:720px) {
  .live-score { left:8px; top:8px }
  .live-score-inner { padding:4px 6px }
  .live-score-text { font-size:13px }
  .live-high { display:none }
}

.crash-banner { position:absolute; left:50%; transform:translateX(-50%); top:18px; display:flex; gap:12px; align-items:center; padding:8px 14px; background:rgba(0,0,0,0.6); color:white; border-radius:999px; z-index:90 }
.banner-content { font-weight:800 }
.celebrate { position:absolute; left:50%; transform:translateX(-50%); top:90px; z-index:95 }
.celebrate-card { background: linear-gradient(90deg,#fff7e6,#ffd9b3); color:#333; padding:10px 16px; border-radius:10px; font-weight:800; box-shadow:0 6px 18px rgba(0,0,0,0.2) }
.level-banner { position:absolute; left:50%; transform:translateX(-50%); top:140px; z-index:98 }
.level-banner-card { background: linear-gradient(90deg,#ffffff, #f1f8ff); color:#111; padding:8px 14px; border-radius:10px; font-weight:900; box-shadow:0 10px 30px rgba(0,0,0,0.18); letter-spacing:2px }
.btn { background:#55d292; color:white; border:none; padding:10px 16px; border-radius:8px; font-weight:800; cursor:pointer }
.btn.small { padding:6px 10px; font-size:14px }
.game-footer { position:fixed; left:0; right:0; bottom:0; display:flex; align-items:center; justify-content:space-between; padding:12px 18px; z-index:160; backdrop-filter: blur(8px) saturate(0.8); background: rgba(10,16,28,0.45) }
.game-footer .footer-left { color:#cde3d7; font-weight:800 }
.game-footer .footer-right { display:flex; gap:8px }
.mute-btn { background:rgba(255,255,255,0.12); color:white; border:1px solid rgba(255,255,255,0.18); font-weight:900; font-size:18px; padding:8px 10px }
.pause-btn { background: rgba(255,255,255,0.06); backdrop-filter: blur(6px); border: 1px solid rgba(255,255,255,0.06) }
.btn:hover { filter:brightness(0.95) }
.btn:active { transform: translateY(1px) }

.start-screen { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:150; /* allow clicks to pass through to header */ pointer-events:none }
.start-card { background:rgba(0, 0, 0, 0.775); color:white; padding:24px; border-radius:12px; text-align:center; box-shadow:0 10px 40px rgba(0,0,0,0.6); width:clamp(280px,36vw,520px); pointer-events:auto }
.start-card h2 { margin:0 0 8px 0 }
.start-card .muted { color:rgba(255,255,255,0.85); margin:6px 0 }
.muted-end { color:rgba(255,255,255,0.85); margin-top: 10px; margin-bottom: 15px}
.start-card .muted-bold { font-size:28px; font-weight:900; letter-spacing:5px; margin-bottom:30px; margin-top:30px; }
/* Keys / arrows for WASD in the start card */
.wasd-row { display:flex; justify-content:center; margin:8px 0 14px 0 }
.wasd-grid { display:grid; grid-template-columns: 48px 48px 48px; grid-template-rows: 48px 48px; gap:4px 10px; align-items:center }
.wasd-cell { display:flex; align-items:center; justify-content:center; position:relative }
.wasd-w { grid-column:2; grid-row:1 }
.wasd-a { grid-column:1; grid-row:2 }
.wasd-s { grid-column:2; grid-row:2 }
.wasd-d { grid-column:3; grid-row:2 }
.wasd-cell kbd { display:inline-block; padding:8px 10px; border-radius:8px; background:rgba(255,255,255,0.06); color:white; border:1px solid rgba(255,255,255,0.06); font-weight:900; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, 'Courier New', monospace }
.wasd-cell .arrow { position:absolute; color:rgba(255,255,255,0.5); font-size:14px; line-height:1; display:inline-flex; align-items:center; justify-content:center; width:20px; height:20px }
.wasd-cell .arrow-up { top:-20px; left:30%; transform:translateX(-50%) }
.wasd-cell .arrow-down { bottom:-32px; left:30%; transform:translateX(-50%) }
.wasd-cell .arrow-left { left:-22px; top:30%; transform:translateY(-50%) }
.wasd-cell .arrow-right { right:-22px; top:30%; transform:translateY(-50%) }
.wasd-cell .arrow { animation: float-xy 1600ms ease-in-out infinite }
@keyframes float-xy { 0% { transform: translateY(0) } 50% { transform: translateY(-4px) } 100% { transform: translateY(0) } }



canvas {
  image-rendering: optimizeQuality;
}

.game-over { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:200; pointer-events:auto }
.game-over-card { background:rgba(0,0,0,0.75); color:white; padding:36px; border-radius:14px; text-align:center; box-shadow:0 20px 60px rgba(0,0,0,0.6) }
.game-over-title { font-size:48px; font-weight:900; letter-spacing:2px; margin-bottom:8px }
.main-screen-title { font-size:45px; font-weight:900; letter-spacing:2px; margin-bottom:8px }
.game-over-sub { font-size:20px; opacity:0.9; margin-bottom:12px }
.game-over-hint { font-size:12px; opacity:0.85; margin-bottom:18px }

.game-over-score { font-size:22px; font-weight:900; color:#ffd27f; margin-bottom:12px; animation: pop-in 360ms cubic-bezier(.2,.9,.2,1) }

@keyframes pop-in {
  0% { transform: scale(0.6); opacity: 0 }
  60% { transform: scale(1.08); opacity: 1 }
  100% { transform: scale(1); opacity: 1 }
}

.game-over-card .mb-5 { margin-bottom: 12px }

/* Username input styles */
.username-input { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); color: white; padding:8px 10px; border-radius:10px; min-width:260px; text-align: center }
.save-username { border-radius:999px; width:40px; height:40px; padding:0; display:inline-flex; align-items:center; justify-content:center; margin-bottom: 50px; }
.save-username.saved { background: rgba(0,0,0,0.6); color: #7fffb1 }
.hud-username-display { font-size:16px; color:#ffd27f }

/* Username bubble in center HUD */
.username-bubble { cursor: pointer; display:inline-flex; align-items:center; gap:8px; padding:6px 12px; min-width:100px; flex:0 0 auto; background: linear-gradient(90deg,#2b3b4f,#1b2a3a); border-radius:999px; border:2px solid rgba(255,255,255,0.04); box-shadow: 0 4px 12px rgba(0,0,0,0.4); }
.username-bubble.placeholder { opacity: 0.85 }
.username-pill-icon { width:20px; height:20px; display:block; margin:0 }
.username-input { min-width:140px; margin-bottom: 50px; }
.save-username { width:36px; height:36px }
.username-text { display:inline-block; color:#ffd27f; max-width:220px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; vertical-align:middle }
.center-info .message { flex:1; text-align:center; margin-left:8px }

/* Start card spacing improvements */
.start-card { padding:28px }
.start-card .username-input { width:320px; max-width:70vw }
.wasd-row { margin-top:8px }

/* header left compact name + dove */
.header-name-wrap { display:flex; align-items:center; gap:8px; margin-left:12px }
.hud-dove-icon { width:28px; height:28px; margin-right:6px }
.username-bubble.small { padding:6px 8px; min-width:120px; margin-right:6px }

/* Hide floating live-score on desktop since header shows score */
.live-score { display:none }

/* Responsive: very compact HUD on small screens */
@media (max-width: 720px) {
  :root { --hud-compact-height: 36px }
  /* make header a single compact row */
  .hud { flex-direction:row; height:var(--hud-compact-height); padding:6px 10px; align-items:center }
  .hud-left, .hud-center, .hud-wallet, .hud-right { display:flex; align-items:center }
  /* hide elements that clutter the small header */
  .hud-logo, .hud-logo.center, .message, .sub, .meter-wrap { display:none !important }
  /* restore translucent blurred header background like desktop */
  .hud { backdrop-filter: blur(6px) saturate(1.05); background: linear-gradient(90deg, rgba(0,0,0,0.45), rgba(0,0,0,0.28)); }
  .hud, .hud * { color: #fff }
  /* show only score, username bubble, and pump.fun wallet link */
  .hud-left { gap:8px; margin-right:8px }
  .score { font-size:14px }
  .score-icon { width:14px; height:14px }
  .center-info { width:auto; justify-content:flex-start; margin:0 }
  .username-bubble { padding:4px 8px; gap:6px }
  .username-pill-icon { width:16px; height:16px }
  .username-text { font-size:13px; max-width:120px }
  .hud-wallet { margin-left:auto }
  .wallet-btn { padding:6px 8px; font-size:12px }
  .wallet-pill-icon { width:14px; height:14px }
  .hud-right { display:none }
  .start-card { width:90vw; padding:16px }
  .start-card .username-input { width: 68vw }
  /* show the live-score on mobile devices only */
  .live-score { display:block }

  /* Keep the pump.fun link and username visible on mobile; hide only the small "sub" line.
    Keep the golden .score pinned to the right but give the header extra padding so it
    won't overlap the pump.fun button. */
  .live-score { display:none !important }
  .hud-wallet { display:flex !important; margin-right:8px }
  .header-name-wrap { display:flex !important }
  .hud-left .sub { display:none !important }
  /* position the golden score at the far right of the header and leave room */
  .hud { position:relative; padding-right: 96px }
  .score { position: absolute !important; right: 12px; top: 8px; font-size:14px; z-index:95 }

  .main-screen-title { font-size: 32px; }
  .muted-bold { font-size: 20px; margin-top: 20px; margin-bottom: 20px; }
  .wasd-row { display: none; }
  .font-bold { font-size: 16px; }
  .muted-end { font-size: 14px; }
  .bottom-msg { font-size: 14px; }
}

/* Toast for name changes */
.username-toast { position: absolute; top: 92px; left: 50%; transform: translateX(-50%); background: linear-gradient(90deg,#ffffff,#ffd9b3); color:#111; padding:10px 16px; border-radius:10px; font-weight:800; box-shadow:0 6px 18px rgba(0,0,0,0.18); z-index:220; animation: toast-in-out 2s ease-in-out }
@keyframes toast-in-out { 0% { transform: translateX(-50%) translateY(-8px); opacity:0 } 10% { transform: translateX(-50%) translateY(0); opacity:1 } 85% { transform: translateX(-50%) translateY(0); opacity:1 } 100% { transform: translateX(-50%) translateY(-8px); opacity:0 } }

/* Night mode tweaks */
.game-root.night .hud { background: linear-gradient(90deg, rgba(0,0,0,0.06), rgba(0,0,0,0.06)); }
.game-root.night .hud-left, .game-root.night .hud-right, .game-root.night .hud-center { color: #ddd }
.game-root.night .start-card, .game-root.night .game-over-card { background: rgba(0,0,0,0.8) }
.game-root.night .bottom-msg { background: rgba(0,0,0,0.6); color: #fff }
</style>
