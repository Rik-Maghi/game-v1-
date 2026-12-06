import { VOCAB_CATEGORIES, VOCAB_LIST } from './vocab.js';
import { sound } from './audio.js';

// ==================== FIGHTERS ROSTER ====================
const FIGHTERS = {
  kazuya: {
    name: 'KAZUYA',
    sub: 'MISHIMA ZAIBATSU',
    idle: 'assets/kazuya_idle.gif',
    atk: 'assets/kazuya_atk.gif',
    ult: 'assets/kazuya_kick.gif',
  },
  law: {
    name: 'MARSHALL LAW',
    sub: 'DRAGON STRIKER',
    idle: 'assets/law_idle.gif',
    atk: 'assets/law_atk.gif',
    ult: 'assets/law_atk.gif',
  },
  jin: {
    name: 'JIN KAZAMA',
    sub: 'LIGHTNING FATE',
    idle: 'assets/jin.gif',
    atk: 'assets/jin.gif',
    ult: 'assets/jin.gif',
  },
  paul: {
    name: 'PAUL PHOENIX',
    sub: 'HOT-BLOODED',
    idle: 'assets/paul.gif',
    atk: 'assets/paul.gif',
    ult: 'assets/paul.gif',
  },
};

// ==================== UI TRANSLATIONS ====================
const I18N = {
  id: {
    lobbyDesc: 'Duel kosakata layar belah ala game fighting! Jawab cepat untuk menyerang, bangun kombo, dan lepaskan Ultimate.',
    mode: 'Mode Permainan',
    mode2p: '2P Duel (Layar Belah)',
    modeAi: '1P vs AI Bot',
    direction: 'Arah Kosakata',
    dirMixed: 'Campuran',
    choices: 'Jumlah Pilihan',
    choice2: '2 Pilihan (Cepat)',
    choice4: '4 Pilihan (Tantangan)',
    category: 'Kategori Kata',
    aiSpeed: 'Kecepatan AI Bot',
    aiEasy: 'Santai',
    aiNormal: 'Normal',
    aiHard: 'Cepat',
    hp: 'HP Awal',
    controlsHint: '<span><strong>Touch / Klik:</strong> Tap langsung sisi P1 & P2</span><span><strong>Keyboard P1:</strong> A / S (atau A S D F)</span><span><strong>Keyboard P2:</strong> K / L (atau J K L ;)</span>',
    startBtn: 'MULAI PERTARUNGAN!',
    promptHintEnId: 'Pilih arti Bahasa Indonesia:',
    promptHintIdEn: 'Pilih arti Bahasa Inggris:',
    stunned: 'TERKEJUT!',
    ultReady: 'ULT SIAP!',
    victory: 'MENANG!',
    rematch: 'MAIN LAGI',
    settings: 'PENGATURAN',
    acc: 'Akurasi',
    combo: 'Kombo Maks',
    hits: 'Serangan',
    hitSuffix: 'HIT',
    ultP1Name: 'DEVIL FIST!',
    ultP2Name: 'DRAGON KICK!',
    block: 'TAHAN!',
    speedBlitz: '⚡ KILAT!',
    speedFast: '⚡ CEPAT!',
    speedPrecise: '✓ TEPAT!',
    speedSlow: 'LAMBAT',
  },
  en: {
    lobbyDesc: 'Split-screen vocabulary fighting duel! Answer fast to strike, build combos, and unleash your Ultimate.',
    mode: 'Game Mode',
    mode2p: '2P Duel (Split-Screen)',
    modeAi: '1P vs AI Bot',
    direction: 'Quiz Direction',
    dirMixed: 'Mixed',
    choices: 'Answer Choices',
    choice2: '2 Choices (Fast)',
    choice4: '4 Choices (Challenge)',
    category: 'Word Category',
    aiSpeed: 'AI Bot Speed',
    aiEasy: 'Chill',
    aiNormal: 'Normal',
    aiHard: 'Fast',
    hp: 'Starting HP',
    controlsHint: '<span><strong>Touch / Click:</strong> Tap P1 & P2 sides directly</span><span><strong>P1 Keys:</strong> A / S (or A S D F)</span><span><strong>P2 Keys:</strong> K / L (or J K L ;)</span>',
    startBtn: 'START FIGHT!',
    promptHintEnId: 'Choose Indonesian meaning:',
    promptHintIdEn: 'Choose English meaning:',
    stunned: 'STUNNED!',
    ultReady: 'ULT READY!',
    victory: 'VICTORY',
    rematch: 'REMATCH',
    settings: 'SETTINGS',
    acc: 'Accuracy',
    combo: 'Max Combo',
    hits: 'Total Hits',
    hitSuffix: 'HIT',
    ultP1Name: 'DEVIL FIST!',
    ultP2Name: 'DRAGON KICK!',
    block: 'BLOCK!',
    speedBlitz: '⚡ BLITZ!',
    speedFast: '⚡ FAST!',
    speedPrecise: '✓ PRECISE!',
    speedSlow: 'SLOW',
  },
};

// ==================== GAME STATE ====================
const state = {
  uiLang: 'id',
  mode: '2p', // '2p' | 'ai'
  direction: 'en-id', // 'en-id' | 'id-en' | 'mixed'
  choicesCount: 2, // 2 | 4
  category: 'all',
  aiSpeed: 'normal', // 'easy' | 'normal' | 'hard'
  maxHp: 1000,
  running: false,
  elapsedSec: 0,
  timerInterval: null,
  aiTimeout: null,
  p1: null,
  p2: null,
};

function createPlayerState(id, name) {
  return {
    id,
    name,
    hp: state.maxHp,
    combo: 0,
    maxCombo: 0,
    ult: 0,
    hits: 0,
    attempts: 0,
    correct: 0,
    locked: false,
    currentQ: null,
  };
}

// ==================== DOM ELEMENTS ====================
const el = {
  app: document.getElementById('app'),
  lobbyOverlay: document.getElementById('lobby-overlay'),
  victoryOverlay: document.getElementById('victory-overlay'),
  selectCategory: document.getElementById('select-category'),
  aiSpeedGroup: document.getElementById('ai-speed-group'),
  matchTimer: document.getElementById('match-timer'),
  ultBanner: document.getElementById('ult-banner'),
  ultBannerText: document.getElementById('ult-banner-text'),
  fxLayer: document.getElementById('fx-layer'),
  p1: {
    name: document.getElementById('p1-name'),
    sub: document.getElementById('p1-sub'),
    spriteImg: document.getElementById('p1-sprite-img'),
    hpText: document.getElementById('p1-hp-text'),
    hpFill: document.getElementById('p1-hp-fill'),
    hpTrail: document.getElementById('p1-hp-trail'),
    manaFill: document.getElementById('p1-mana-fill'),
    manaText: document.getElementById('p1-mana-text'),
    fighter: document.getElementById('fighter-p1'),
    comboBadge: document.getElementById('p1-combo-badge'),
    ultLabel: document.getElementById('p1-ult-label'),
    ultFill: document.getElementById('p1-ult-fill'),
    dirPill: document.getElementById('p1-dir-pill'),
    promptHint: document.getElementById('p1-prompt-hint'),
    word: document.getElementById('p1-word'),
    options: document.getElementById('p1-options'),
    cooldown: document.getElementById('p1-cooldown'),
    cooldownText: document.getElementById('p1-cooldown-text'),
  },
  p2: {
    name: document.getElementById('p2-name'),
    sub: document.getElementById('p2-sub'),
    spriteImg: document.getElementById('p2-sprite-img'),
    tagBadge: document.getElementById('p2-tag-badge'),
    panelLabel: document.getElementById('p2-panel-label'),
    hpText: document.getElementById('p2-hp-text'),
    hpFill: document.getElementById('p2-hp-fill'),
    hpTrail: document.getElementById('p2-hp-trail'),
    manaFill: document.getElementById('p2-mana-fill'),
    manaText: document.getElementById('p2-mana-text'),
    fighter: document.getElementById('fighter-p2'),
    comboBadge: document.getElementById('p2-combo-badge'),
    ultLabel: document.getElementById('p2-ult-label'),
    ultFill: document.getElementById('p2-ult-fill'),
    dirPill: document.getElementById('p2-dir-pill'),
    promptHint: document.getElementById('p2-prompt-hint'),
    word: document.getElementById('p2-word'),
    options: document.getElementById('p2-options'),
    cooldown: document.getElementById('p2-cooldown'),
    cooldownText: document.getElementById('p2-cooldown-text'),
  },
};

// ==================== INITIALIZATION ====================
function init() {
  populateCategories();
  bindLobbyControls();
  bindHudControls();
  bindKeyboardControls();
  applyUiLanguage();
}

function populateCategories() {
  el.selectCategory.innerHTML = '';
  Object.values(VOCAB_CATEGORIES).forEach((cat) => {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = state.uiLang === 'id' ? cat.labelId : cat.labelEn;
    el.selectCategory.appendChild(opt);
  });
  el.selectCategory.value = state.category;
}

function applyUiLanguage() {
  const t = I18N[state.uiLang];
  document.documentElement.lang = state.uiLang;

  document.getElementById('lobby-desc').textContent = t.lobbyDesc;
  document.getElementById('lbl-mode').textContent = t.mode;
  document.getElementById('mode-2p').textContent = t.mode2p;
  document.getElementById('mode-ai').textContent = t.modeAi;
  document.getElementById('lbl-direction').textContent = t.direction;
  document.getElementById('dir-mixed').textContent = t.dirMixed;
  document.getElementById('lbl-choices').textContent = t.choices;
  document.getElementById('choice-2').textContent = t.choice2;
  document.getElementById('choice-4').textContent = t.choice4;
  document.getElementById('lbl-category').textContent = t.category;
  document.getElementById('lbl-aispeed').textContent = t.aiSpeed;
  document.getElementById('ai-easy').textContent = t.aiEasy;
  document.getElementById('ai-normal').textContent = t.aiNormal;
  document.getElementById('ai-hard').textContent = t.aiHard;
  document.getElementById('lbl-hp').textContent = t.hp;
  document.getElementById('controls-hint').innerHTML = t.controlsHint;
  document.getElementById('btn-start-match').textContent = t.startBtn;

  document.getElementById('victory-label').textContent = t.victory;
  document.getElementById('btn-rematch').textContent = t.rematch;
  document.getElementById('btn-back-lobby').textContent = t.settings;
  document.getElementById('lbl-acc-1').textContent = t.acc;
  document.getElementById('lbl-acc-2').textContent = t.acc;
  document.getElementById('lbl-combo-1').textContent = t.combo;
  document.getElementById('lbl-combo-2').textContent = t.combo;
  document.getElementById('lbl-hits-1').textContent = t.hits;
  document.getElementById('lbl-hits-2').textContent = t.hits;
  document.getElementById('ui-lang-badge').textContent = state.uiLang.toUpperCase();

  el.p1.cooldownText.textContent = t.stunned;
  el.p2.cooldownText.textContent = t.stunned;

  populateCategories();
  if (state.running) {
    if (state.p1?.currentQ) updateQuestionHint('p1', state.p1.currentQ.dir);
    if (state.p2?.currentQ) updateQuestionHint('p2', state.p2.currentQ.dir);
  }
}

function bindSegmented(containerId, onChange) {
  const container = document.getElementById(containerId);
  container.addEventListener('click', (e) => {
    const btn = e.target.closest('.seg-btn');
    if (!btn) return;
    container.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    onChange(btn.dataset.val);
  });
}

function bindLobbyControls() {
  document.getElementById('lobby-lang-id').addEventListener('click', () => {
    state.uiLang = 'id';
    document.getElementById('lobby-lang-id').classList.add('active');
    document.getElementById('lobby-lang-en').classList.remove('active');
    applyUiLanguage();
  });

  document.getElementById('lobby-lang-en').addEventListener('click', () => {
    state.uiLang = 'en';
    document.getElementById('lobby-lang-en').classList.add('active');
    document.getElementById('lobby-lang-id').classList.remove('active');
    applyUiLanguage();
  });

  bindSegmented('seg-mode', (val) => {
    state.mode = val;
    el.aiSpeedGroup.style.display = val === 'ai' ? 'flex' : 'none';
  });

  bindSegmented('seg-dir', (val) => {
    state.direction = val;
  });

  bindSegmented('seg-choices', (val) => {
    state.choicesCount = Number(val);
  });

  bindSegmented('seg-aispeed', (val) => {
    state.aiSpeed = val;
  });

  bindSegmented('seg-hp', (val) => {
    state.maxHp = Number(val);
  });

  el.selectCategory.addEventListener('change', (e) => {
    state.category = e.target.value;
  });

  document.getElementById('btn-start-match').addEventListener('click', () => {
    startMatch();
  });

  document.getElementById('btn-rematch').addEventListener('click', () => {
    el.victoryOverlay.classList.add('hidden');
    startMatch();
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    el.victoryOverlay.classList.add('hidden');
    el.lobbyOverlay.classList.remove('hidden');
  });
}

function bindHudControls() {
  document.getElementById('btn-lang-toggle').addEventListener('click', () => {
    state.uiLang = state.uiLang === 'id' ? 'en' : 'id';
    document.getElementById('lobby-lang-id').classList.toggle('active', state.uiLang === 'id');
    document.getElementById('lobby-lang-en').classList.toggle('active', state.uiLang === 'en');
    applyUiLanguage();
  });

  const btnMute = document.getElementById('btn-mute');
  btnMute.addEventListener('click', () => {
    const muted = sound.toggleMute();
    btnMute.textContent = muted ? '🔇' : '🔊';
  });

  document.getElementById('btn-menu').addEventListener('click', () => {
    stopMatch();
    el.lobbyOverlay.classList.remove('hidden');
  });
}

// ==================== MATCH LIFECYCLE ====================
function startMatch() {
  stopMatch();
  sound.init();
  sound.playStart();

  state.running = true;
  state.elapsedSec = 0;
  state.p1 = createPlayerState('p1', FIGHTERS.kazuya.name);
  state.p2 = createPlayerState('p2', FIGHTERS.law.name);
  state.p1.char = FIGHTERS.kazuya;
  state.p2.char = FIGHTERS.law;

  el.p1.name.textContent = FIGHTERS.kazuya.name;
  el.p1.sub.textContent = FIGHTERS.kazuya.sub;
  el.p1.spriteImg.src = FIGHTERS.kazuya.idle;

  el.p2.name.textContent = FIGHTERS.law.name;
  el.p2.sub.textContent = FIGHTERS.law.sub;
  el.p2.spriteImg.src = FIGHTERS.law.idle;

  const isAi = state.mode === 'ai';
  el.p2.tagBadge.textContent = isAi ? 'AI' : 'P2';
  el.p2.panelLabel.textContent = isAi ? 'AI BOT' : 'P2';

  el.p1.fighter.classList.remove('is-ko', 'is-dashing', 'is-striking', 'is-hit', 'is-ult-ready');
  el.p2.fighter.classList.remove('is-ko', 'is-dashing', 'is-striking', 'is-hit', 'is-ult-ready');
  el.p1.cooldown.classList.add('hidden');
  el.p2.cooldown.classList.add('hidden');

  updateHud();
  el.lobbyOverlay.classList.add('hidden');
  el.victoryOverlay.classList.add('hidden');

  nextQuestion('p1');
  nextQuestion('p2');

  el.matchTimer.textContent = '00:00';
  state.timerInterval = setInterval(() => {
    state.elapsedSec += 1;
    const mins = String(Math.floor(state.elapsedSec / 60)).padStart(2, '0');
    const secs = String(state.elapsedSec % 60).padStart(2, '0');
    el.matchTimer.textContent = `${mins}:${secs}`;
  }, 1000);

  if (isAi) {
    scheduleAiTurn();
  }
}

function stopMatch() {
  state.running = false;
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
  if (state.aiTimeout) {
    clearTimeout(state.aiTimeout);
    state.aiTimeout = null;
  }
}

// ==================== QUESTION GENERATION ====================
function getFilteredPool() {
  if (state.category === 'all') return VOCAB_LIST;
  return VOCAB_LIST.filter((w) => w.cat === state.category);
}

function nextQuestion(playerKey) {
  if (!state.running) return;
  const pool = getFilteredPool();
  const target = pool[Math.floor(Math.random() * pool.length)];

  let dir = state.direction;
  if (dir === 'mixed') {
    dir = Math.random() < 0.5 ? 'en-id' : 'id-en';
  }

  const promptText = dir === 'en-id' ? target.en : target.id;
  const correctText = dir === 'en-id' ? target.id : target.en;

  const distractors = [];
  const used = new Set([correctText]);
  while (distractors.length < state.choicesCount - 1 && used.size < pool.length) {
    const cand = pool[Math.floor(Math.random() * pool.length)];
    const candText = dir === 'en-id' ? cand.id : cand.en;
    if (!used.has(candText)) {
      used.add(candText);
      distractors.push(candText);
    }
  }

  const options = [
    { text: correctText, isCorrect: true },
    ...distractors.map((text) => ({ text, isCorrect: false })),
  ];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  state[playerKey].currentQ = { dir, promptText, correctText, options };
  state[playerKey].questionStartTime = performance.now();
  renderQuestion(playerKey);
}

function updateQuestionHint(playerKey, dir) {
  const t = I18N[state.uiLang];
  el[playerKey].dirPill.textContent = dir === 'en-id' ? 'EN → ID' : 'ID → EN';
  el[playerKey].promptHint.textContent = dir === 'en-id' ? t.promptHintEnId : t.promptHintIdEn;
}

function renderQuestion(playerKey) {
  const q = state[playerKey].currentQ;
  const dom = el[playerKey];
  updateQuestionHint(playerKey, q.dir);
  dom.word.textContent = q.promptText;

  const keys = playerKey === 'p1'
    ? (state.choicesCount === 2 ? ['A', 'S'] : ['A', 'S', 'D', 'F'])
    : (state.choicesCount === 2 ? ['K', 'L'] : ['J', 'K', 'L', ';']);

  dom.options.className = 'options-grid' + (state.choicesCount === 4 ? ' cols-2' : '');
  dom.options.innerHTML = '';

  q.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.type = 'button';
    btn.dataset.idx = String(idx);
    btn.innerHTML = `
      <span class="option-key">${keys[idx]}</span>
      <span class="option-text">${opt.text}</span>
    `;

    // pointerdown enables simultaneous multi-touch on smartboards/tablets
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (playerKey === 'p2' && state.mode === 'ai') return;
      handleAnswer(playerKey, idx, btn);
    });

    dom.options.appendChild(btn);
  });
}

// ==================== COMBAT & INPUT HANDLING ====================
function handleAnswer(playerKey, optionIdx, btnEl = null) {
  if (!state.running) return;
  const attacker = state[playerKey];
  if (attacker.locked || !attacker.currentQ) return;

  const defenderKey = playerKey === 'p1' ? 'p2' : 'p1';
  const defender = state[defenderKey];
  const chosen = attacker.currentQ.options[optionIdx];
  if (!chosen) return;

  attacker.attempts += 1;

  if (!btnEl) {
    btnEl = el[playerKey].options.querySelector(`[data-idx="${optionIdx}"]`);
  }

  if (chosen.isCorrect) {
    const t = I18N[state.uiLang];
    const reactionMs = performance.now() - (attacker.questionStartTime || performance.now());

    attacker.correct += 1;
    attacker.combo += 1;
    attacker.hits += 1;
    if (attacker.combo > attacker.maxCombo) attacker.maxCombo = attacker.combo;

    if (btnEl) btnEl.classList.add('is-correct');

    // Speed multiplier & Mana gain
    let speedMult = 1.0;
    let manaGain = 22;
    let speedTag = t.speedPrecise;

    if (reactionMs < 1200) {
      speedMult = 1.5;
      manaGain = 35;
      speedTag = t.speedBlitz;
    } else if (reactionMs < 2200) {
      speedMult = 1.25;
      manaGain = 28;
      speedTag = t.speedFast;
    } else if (reactionMs >= 4000) {
      speedMult = 0.75;
      manaGain = 15;
      speedTag = t.speedSlow;
    }

    // Accuracy & Combo precision multiplier
    const accRatio = attacker.correct / attacker.attempts;
    const accMult = accRatio >= 0.85 ? 1.15 : accRatio < 0.6 ? 0.85 : 1.0;
    const comboMult = 1 + Math.min(attacker.combo - 1, 5) * 0.1;

    // Calculate Damage & Ultimate
    const isUlt = attacker.ult >= 100;
    let damage = Math.round(90 * speedMult * accMult * comboMult);

    if (isUlt) {
      damage = Math.round(damage * 2.1 + 80);
      attacker.ult = 0;
      sound.playUltimate();
      showUltBanner(playerKey === 'p1' ? t.ultP1Name : t.ultP2Name);
    } else {
      attacker.ult = Math.min(100, attacker.ult + manaGain);
      sound.playHit(attacker.combo);
    }

    defender.hp = Math.max(0, defender.hp - damage);
    triggerCombatAnimations(playerKey, defenderKey, damage, isUlt, attacker.combo, speedTag);
    updateHud();

    if (defender.hp <= 0) {
      endMatch(playerKey);
      return;
    }

    attacker.locked = true;
    setTimeout(() => {
      attacker.locked = false;
      nextQuestion(playerKey);
    }, 320);
  } else {
    // Wrong Answer -> Combo Reset + Mana Penalty + Brief Stun
    attacker.combo = 0;
    attacker.ult = Math.max(0, attacker.ult - 10);
    sound.playWrong();
    if (btnEl) btnEl.classList.add('is-wrong');

    attacker.locked = true;
    el[playerKey].cooldown.classList.remove('hidden');
    updateHud();

    setTimeout(() => {
      el[playerKey].cooldown.classList.add('hidden');
      attacker.locked = false;
      nextQuestion(playerKey);
    }, 750);
  }
}

function triggerCombatAnimations(atkKey, defKey, damage, isUlt, combo, speedTag = '') {
  const atkEl = el[atkKey].fighter;
  const defEl = el[defKey].fighter;
  const atkChar = state[atkKey].char;

  clearTimeout(atkEl._dashTimer);
  clearTimeout(atkEl._resetTimer);
  atkEl.classList.remove('is-dashing', 'is-striking');
  defEl.classList.remove('is-hit');
  void atkEl.offsetWidth; // force reflow

  // Phase 1: Dash / Maju ke arah lawan
  if (atkChar) {
    el[atkKey].spriteImg.src = atkChar.idle;
  }
  atkEl.classList.add('is-dashing');

  // Phase 2: Setelah sampai depan lawan, jalankan animasi serangan + impact
  atkEl._dashTimer = setTimeout(() => {
    atkEl.classList.remove('is-dashing');
    atkEl.classList.add('is-striking');
    defEl.classList.add('is-hit');

    if (atkChar) {
      el[atkKey].spriteImg.src = isUlt ? atkChar.ult : atkChar.atk;
    }

    spawnHitSpark(defKey);
    spawnDamagePopup(defKey, `-${damage}`, atkKey, isUlt, isUlt ? 'ULTIMATE!' : speedTag);

    el.app.classList.remove('screen-shake');
    void el.app.offsetWidth;
    if (isUlt || combo >= 3) {
      el.app.classList.add('screen-shake');
    }
  }, 150);

  // Phase 3: Kembali ke posisi semula
  atkEl._resetTimer = setTimeout(() => {
    atkEl.classList.remove('is-dashing', 'is-striking');
    defEl.classList.remove('is-hit');
    if (atkChar) {
      el[atkKey].spriteImg.src = atkChar.idle;
    }
  }, 470);
}

function spawnHitSpark(targetKey) {
  const spark = document.createElement('div');
  spark.className = 'hit-spark';
  spark.style.left = targetKey === 'p1' ? '22%' : '78%';
  spark.style.top = '52%';
  el.fxLayer.appendChild(spark);
  setTimeout(() => spark.remove(), 300);
}

function spawnDamagePopup(targetKey, text, attackerKey, isUlt = false, subTag = '') {
  const pop = document.createElement('div');
  pop.className = `dmg-popup ${attackerKey === 'p1' ? 'dmg-p1' : 'dmg-p2'} ${isUlt ? 'dmg-ult' : ''}`;
  pop.innerHTML = subTag ? `${text}<span class="dmg-sub">${subTag}</span>` : text;
  pop.style.left = targetKey === 'p1' ? '22%' : '78%';
  pop.style.top = '30%';
  el.fxLayer.appendChild(pop);
  setTimeout(() => pop.remove(), 750);
}

function showUltBanner(text) {
  el.ultBannerText.textContent = text;
  el.ultBanner.classList.remove('hidden');
  el.ultBanner.style.animation = 'none';
  void el.ultBanner.offsetWidth;
  el.ultBanner.style.animation = '';
  setTimeout(() => {
    el.ultBanner.classList.add('hidden');
  }, 900);
}

function updateHud() {
  const t = I18N[state.uiLang];

  ['p1', 'p2'].forEach((k) => {
    const p = state[k];
    const dom = el[k];
    const pct = Math.max(0, (p.hp / state.maxHp) * 100);

    dom.hpText.textContent = `${p.hp} / ${state.maxHp}`;
    dom.hpFill.style.width = `${pct}%`;
    dom.hpTrail.style.width = `${pct}%`;

    dom.ultFill.style.width = `${p.ult}%`;
    dom.manaFill.style.width = `${p.ult}%`;

    if (p.ult >= 100) {
      dom.ultLabel.textContent = t.ultReady;
      dom.ultLabel.classList.add('ult-ready');
      dom.manaText.textContent = t.ultReady;
      dom.manaText.classList.add('mana-ready');
      dom.fighter.classList.add('is-ult-ready');
    } else {
      dom.ultLabel.textContent = `ULT ${p.ult}%`;
      dom.ultLabel.classList.remove('ult-ready');
      dom.manaText.textContent = `MANA ${p.ult}/100`;
      dom.manaText.classList.remove('mana-ready');
      dom.fighter.classList.remove('is-ult-ready');
    }

    if (p.combo >= 2) {
      dom.comboBadge.textContent = `${p.combo} ${t.hitSuffix}`;
      dom.comboBadge.classList.remove('hidden');
    } else {
      dom.comboBadge.classList.add('hidden');
    }
  });
}

// ==================== AI BOT OPPONENT ====================
function scheduleAiTurn() {
  if (!state.running || state.mode !== 'ai') return;

  const speedRanges = {
    easy: [1900, 3000],
    normal: [1200, 2100],
    hard: [750, 1400],
  };
  const [minMs, maxMs] = speedRanges[state.aiSpeed] || speedRanges.normal;
  const delay = minMs + Math.random() * (maxMs - minMs);

  state.aiTimeout = setTimeout(() => {
    if (!state.running) return;
    if (!state.p2.locked && state.p2.currentQ) {
      const accuracy = state.aiSpeed === 'hard' ? 0.92 : state.aiSpeed === 'normal' ? 0.82 : 0.72;
      const pickCorrect = Math.random() < accuracy;
      const opts = state.p2.currentQ.options;
      let idx = opts.findIndex((o) => o.isCorrect);
      if (!pickCorrect) {
        const wrongIndices = opts.map((o, i) => (!o.isCorrect ? i : -1)).filter((i) => i !== -1);
        if (wrongIndices.length > 0) {
          idx = wrongIndices[Math.floor(Math.random() * wrongIndices.length)];
        }
      }
      handleAnswer('p2', idx);
    }
    scheduleAiTurn();
  }, delay);
}

// ==================== KEYBOARD CONTROLS ====================
function bindKeyboardControls() {
  window.addEventListener('keydown', (e) => {
    if (!state.running) return;
    const key = e.key.toLowerCase();

    const p1Map = state.choicesCount === 2
      ? { a: 0, s: 1 }
      : { a: 0, s: 1, d: 2, f: 3 };

    const p2Map = state.choicesCount === 2
      ? { k: 0, l: 1 }
      : { j: 0, k: 1, l: 2, ';': 3 };

    if (key in p1Map) {
      e.preventDefault();
      handleAnswer('p1', p1Map[key]);
    } else if (state.mode === '2p' && key in p2Map) {
      e.preventDefault();
      handleAnswer('p2', p2Map[key]);
    }
  });
}

// ==================== END MATCH / VICTORY ====================
function endMatch(winnerKey) {
  stopMatch();
  const loserKey = winnerKey === 'p1' ? 'p2' : 'p1';
  el[loserKey].fighter.classList.add('is-ko');

  sound.playKO();
  setTimeout(() => sound.playVictory(), 450);

  const winner = state[winnerKey];
  const winnerTag = winnerKey === 'p1' ? 'P1' : (state.mode === 'ai' ? 'AI BOT' : 'P2');

  document.getElementById('winner-name').textContent = `${winnerTag} / ${winner.name}`;
  document.getElementById('stat-p1-head').textContent = `P1 · ${state.p1.name}`;
  document.getElementById('stat-p2-head').textContent = state.mode === 'ai' ? `AI · ${state.p2.name}` : `P2 · ${state.p2.name}`;

  const acc1 = state.p1.attempts ? Math.round((state.p1.correct / state.p1.attempts) * 100) : 0;
  const acc2 = state.p2.attempts ? Math.round((state.p2.correct / state.p2.attempts) * 100) : 0;

  document.getElementById('stat-p1-acc').textContent = `${acc1}%`;
  document.getElementById('stat-p1-combo').textContent = state.p1.maxCombo;
  document.getElementById('stat-p1-hits').textContent = state.p1.hits;

  document.getElementById('stat-p2-acc').textContent = `${acc2}%`;
  document.getElementById('stat-p2-combo').textContent = state.p2.maxCombo;
  document.getElementById('stat-p2-hits').textContent = state.p2.hits;

  setTimeout(() => {
    el.victoryOverlay.classList.remove('hidden');
  }, 750);
}

init();
