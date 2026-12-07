import { VOCAB_CATEGORIES, VOCAB_LIST } from './vocab.js';
import { sound } from './audio.js';
import { extractTextFromPdf, generateQuizWithGemini, generateQuizOffline } from './pdf-quiz.js';
import { HostRoomManager, ClientRoomManager } from './multiplayer.js';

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
    mode2p: '2P Lokal',
    modeAi: '1P vs AI Bot',
    modeHost: 'Dosen (Buat Room)',
    modeJoin: 'Murid (Gabung Room)',
    startHost: 'BUKA ROOM DOSEN',
    startJoin: 'GABUNG ROOM',
    findNextOpponent: 'CARI LAWAN (RUANG TUNGGU)',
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
    mode2p: '2P Local',
    modeAi: '1P vs AI Bot',
    modeHost: 'Lecturer (Host Room)',
    modeJoin: 'Student (Join Room)',
    startHost: 'OPEN LECTURER ROOM',
    startJoin: 'JOIN ROOM',
    findNextOpponent: 'FIND NEXT OPPONENT (WAIT ROOM)',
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
  customDeck: null,
  botConfigs: [], // [{ hp, speed }]
  onlineMatch: null, // { matchId, mySide, deck }
  hostManager: null,
  clientManager: null,
  waitTimerInterval: null,
  waitSeconds: 0,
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
  hostDashboardOverlay: document.getElementById('host-dashboard-overlay'),
  waitingOverlay: document.getElementById('waiting-overlay'),
  selectCategory: document.getElementById('select-category'),
  aiSpeedGroup: document.getElementById('ai-speed-group'),
  localDirGroup: document.getElementById('local-dir-group'),
  localCatGroup: document.getElementById('local-cat-group'),
  choicesGroup: document.getElementById('choices-group'),
  hpGroup: document.getElementById('hp-group'),
  pdfDeckSetup: document.getElementById('pdf-deck-setup'),
  hostBotSetup: document.getElementById('host-bot-setup'),
  studentSetup: document.getElementById('student-setup'),
  p1Panel: document.getElementById('p1-panel'),
  p2Panel: document.getElementById('p2-panel'),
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
  document.getElementById('mode-host').textContent = t.modeHost;
  document.getElementById('mode-join').textContent = t.modeJoin;
  updateStartButtonLabel();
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
  updateStartButtonLabel();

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

function updateStartButtonLabel() {
  const t = I18N[state.uiLang];
  const btn = document.getElementById('btn-start-match');
  if (state.mode === 'host') btn.textContent = t.startHost;
  else if (state.mode === 'join') btn.textContent = t.startJoin;
  else btn.textContent = t.startBtn;
}

function bindLobbyControls() {
  const savedKey = localStorage.getItem('wfa_gemini_key') || '';
  const apiInput = document.getElementById('gemini-api-input');
  if (apiInput && savedKey) apiInput.value = savedKey;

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
    const isLocalOrAi = val === '2p' || val === 'ai';
    el.aiSpeedGroup.style.display = val === 'ai' ? 'flex' : 'none';
    el.localDirGroup.style.display = isLocalOrAi ? 'flex' : 'none';
    el.localCatGroup.style.display = isLocalOrAi ? 'flex' : 'none';
    el.choicesGroup.style.display = val === 'join' ? 'none' : 'flex';
    el.hpGroup.style.display = val === 'join' ? 'none' : 'flex';
    el.pdfDeckSetup.classList.toggle('hidden', val === 'join');
    el.hostBotSetup.classList.toggle('hidden', val !== 'host');
    el.studentSetup.classList.toggle('hidden', val !== 'join');
    updateStartButtonLabel();
  });

  document.getElementById('btn-add-bot').addEventListener('click', () => {
    state.botConfigs.push({ hp: state.maxHp, speed: 'normal' });
    renderBotConfigList();
  });

  document.getElementById('btn-live-add-bot').addEventListener('click', () => {
    if (!state.hostManager) return;
    const hp = Number(document.getElementById('live-bot-hp').value) || state.maxHp;
    const speed = document.getElementById('live-bot-speed').value || 'normal';
    state.hostManager.addBot({ hp, speed });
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

  // PDF Quiz Generator for Lecturer
  document.getElementById('btn-generate-quiz').addEventListener('click', async () => {
    const fileInput = document.getElementById('pdf-file-input');
    const statusEl = document.getElementById('deck-status');
    const file = fileInput.files?.[0];
    if (!file) {
      statusEl.textContent = state.uiLang === 'id' ? 'Pilih file PDF terlebih dahulu!' : 'Please select a PDF file first!';
      return;
    }

    const apiKey = apiInput.value.trim();
    if (apiKey) localStorage.setItem('wfa_gemini_key', apiKey);

    try {
      statusEl.textContent = state.uiLang === 'id' ? 'Membaca isi slide PDF...' : 'Extracting text from PDF slides...';
      const slideText = await extractTextFromPdf(file);
      if (!slideText || slideText.length < 30) {
        statusEl.textContent = state.uiLang === 'id' ? 'Teks PDF tidak terbaca (mungkin berupa gambar scan).' : 'Could not extract text from PDF.';
        return;
      }

      if (apiKey) {
        statusEl.textContent = state.uiLang === 'id' ? 'Membuat soal dengan Gemini AI...' : 'Generating quiz with Gemini AI...';
        state.customDeck = await generateQuizWithGemini(slideText, apiKey, state.uiLang, state.choicesCount, 15);
      } else {
        statusEl.textContent = state.uiLang === 'id' ? 'Membuat soal offline dari kata kunci slide...' : 'Generating offline quiz from slide keywords...';
        state.customDeck = generateQuizOffline(slideText, state.choicesCount);
      }

      if (!state.customDeck || state.customDeck.length === 0) {
        statusEl.textContent = state.uiLang === 'id' ? 'Gagal membuat soal dari PDF ini. Coba masukkan Gemini API Key.' : 'Could not generate questions. Try adding a Gemini API Key.';
        state.customDeck = null;
      } else {
        statusEl.textContent = state.uiLang === 'id'
          ? `Siap! ${state.customDeck.length} soal berhasil dibuat dari ${file.name}.`
          : `Ready! ${state.customDeck.length} questions generated from ${file.name}.`;
      }
    } catch (err) {
      statusEl.textContent = `Error: ${err.message}`;
    }
  });

  document.getElementById('btn-reset-deck').addEventListener('click', () => {
    state.customDeck = null;
    document.getElementById('pdf-file-input').value = '';
    document.getElementById('deck-status').textContent = state.uiLang === 'id'
      ? 'Kembali menggunakan bank kosakata bawaan.'
      : 'Switched back to built-in vocabulary deck.';
  });

  document.getElementById('btn-start-match').addEventListener('click', () => {
    if (state.mode === 'host') {
      startLecturerRoom();
    } else if (state.mode === 'join') {
      joinLecturerRoom();
    } else {
      startMatch();
    }
  });

  document.getElementById('btn-rematch').addEventListener('click', () => {
    el.victoryOverlay.classList.add('hidden');
    if (state.onlineMatch && state.clientManager) {
      state.onlineMatch = null;
      enterWaitingRoom();
      state.clientManager.sendReadyToWait();
    } else {
      startMatch();
    }
  });

  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    el.victoryOverlay.classList.add('hidden');
    if (state.clientManager) {
      state.clientManager.destroy();
      state.clientManager = null;
      state.onlineMatch = null;
    }
    el.lobbyOverlay.classList.remove('hidden');
  });

  document.getElementById('btn-copy-code').addEventListener('click', () => {
    const code = document.getElementById('host-room-code').textContent;
    navigator.clipboard?.writeText(code);
  });

  document.getElementById('btn-close-room').addEventListener('click', () => {
    if (state.hostManager) {
      state.hostManager.destroy();
      state.hostManager = null;
    }
    el.hostDashboardOverlay.classList.add('hidden');
    el.lobbyOverlay.classList.remove('hidden');
  });

  document.getElementById('btn-leave-room').addEventListener('click', () => {
    stopWaitTimer();
    if (state.clientManager) {
      state.clientManager.destroy();
      state.clientManager = null;
    }
    el.waitingOverlay.classList.add('hidden');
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

  // Custom PDF / Room Deck (works for Online Room, 2P Lokal, and 1P vs AI)
  const activeDeck = state.onlineMatch?.deck || state.customDeck || null;
  if (activeDeck && activeDeck.length > 0) {
    const q = activeDeck[Math.floor(Math.random() * activeDeck.length)];
    const options = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.answerIdx,
    }));
    state[playerKey].currentQ = { dir: 'custom', promptText: q.prompt, correctText: q.options[q.answerIdx], options };
    state[playerKey].questionStartTime = performance.now();
    renderQuestion(playerKey);
    return;
  }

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
  if (dir === 'custom') {
    el[playerKey].dirPill.textContent = 'SLIDE QUIZ';
    el[playerKey].promptHint.textContent = state.uiLang === 'id' ? 'Pilih jawaban yang tepat:' : 'Choose the correct answer:';
    return;
  }
  el[playerKey].dirPill.textContent = dir === 'en-id' ? 'EN → ID' : 'ID → EN';
  el[playerKey].promptHint.textContent = dir === 'en-id' ? t.promptHintEnId : t.promptHintIdEn;
}

function renderQuestion(playerKey) {
  const q = state[playerKey].currentQ;
  const dom = el[playerKey];
  updateQuestionHint(playerKey, q.dir);
  dom.word.textContent = q.promptText;
  dom.word.classList.toggle('is-sentence', q.promptText.length > 22);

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
      if (state.onlineMatch && playerKey !== state.onlineMatch.mySide) return;
      handleAnswer(playerKey, idx, btn);
    });

    dom.options.appendChild(btn);
  });
}

// ==================== COMBAT & INPUT HANDLING ====================
function handleAnswer(playerKey, optionIdx, btnEl = null) {
  if (!state.running) return;
  if (state.onlineMatch && playerKey !== state.onlineMatch.mySide) return;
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

    if (state.onlineMatch && state.clientManager) {
      state.clientManager.sendAction({
        matchId: state.onlineMatch.matchId,
        correct: true,
        damage,
        isUlt,
        combo: attacker.combo,
        speedTag,
        mana: attacker.ult,
      });
    } else {
      defender.hp = Math.max(0, defender.hp - damage);
      triggerCombatAnimations(playerKey, defenderKey, damage, isUlt, attacker.combo, speedTag);
      updateHud();

      if (defender.hp <= 0) {
        endMatch(playerKey);
        return;
      }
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

    if (state.onlineMatch && state.clientManager) {
      state.clientManager.sendAction({
        matchId: state.onlineMatch.matchId,
        correct: false,
        damage: 0,
        combo: 0,
        mana: attacker.ult,
      });
    }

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
    const pMaxHp = p.maxHp || state.maxHp;
    const pct = Math.max(0, (p.hp / pMaxHp) * 100);

    dom.hpText.textContent = `${p.hp} / ${pMaxHp}`;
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

// ==================== LECTURER ROOM & STUDENT ONLINE ====================
function buildFallbackVocabDeck(choicesCount) {
  return VOCAB_LIST.slice(0, 40).map((item) => {
    const distractors = [];
    const used = new Set([item.id]);
    while (distractors.length < choicesCount - 1) {
      const cand = VOCAB_LIST[Math.floor(Math.random() * VOCAB_LIST.length)].id;
      if (!used.has(cand)) {
        used.add(cand);
        distractors.push(cand);
      }
    }
    const opts = [item.id, ...distractors];
    let answerIdx = 0;
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
      if (i === answerIdx) answerIdx = j;
      else if (j === answerIdx) answerIdx = i;
    }
    return { prompt: item.en, options: opts, answerIdx };
  });
}

async function startLecturerRoom() {
  const statusEl = document.getElementById('deck-status');
  const deck = state.customDeck && state.customDeck.length > 0
    ? state.customDeck
    : buildFallbackVocabDeck(state.choicesCount);

  statusEl.textContent = state.uiLang === 'id' ? 'Membuka Room Dosen...' : 'Opening Lecturer Room...';

  try {
    state.hostManager = new HostRoomManager({
      onStateChange: (info) => renderHostDashboard(info),
      onError: (msg) => {
        statusEl.textContent = `Room Error: ${msg}`;
      },
    });

    const code = await state.hostManager.createRoom({
      deck,
      maxHp: state.maxHp,
      choicesCount: state.choicesCount,
      bots: state.botConfigs,
    });

    document.getElementById('live-bot-hp').value = state.maxHp;
    document.getElementById('host-room-code').textContent = code;
    el.lobbyOverlay.classList.add('hidden');
    el.hostDashboardOverlay.classList.remove('hidden');
  } catch (err) {
    statusEl.textContent = `Gagal membuka room: ${err.message}`;
  }
}

function renderBotConfigList() {
  const listEl = document.getElementById('bot-config-list');
  const lblEl = document.getElementById('lbl-host-bot');
  const t = I18N[state.uiLang];

  lblEl.textContent = state.uiLang === 'id'
    ? `Daftar AI Bot di Room (${state.botConfigs.length} Bot)`
    : `Room AI Bots (${state.botConfigs.length} Bots)`;

  listEl.innerHTML = '';
  state.botConfigs.forEach((bot, idx) => {
    const row = document.createElement('div');
    row.className = 'bot-config-row';
    row.innerHTML = `
      <span class="bot-row-label">🤖 Bot #${idx + 1}</span>
      <input type="number" class="styled-input" value="${bot.hp}" min="100" max="5000" step="100" title="HP Bot" />
      <select class="styled-select">
        <option value="easy" ${bot.speed === 'easy' ? 'selected' : ''}>${t.aiEasy}</option>
        <option value="normal" ${bot.speed === 'normal' ? 'selected' : ''}>${t.aiNormal}</option>
        <option value="hard" ${bot.speed === 'hard' ? 'selected' : ''}>${t.aiHard}</option>
      </select>
      <button type="button" class="secondary-btn small-btn danger-btn">✕</button>
    `;

    const hpInput = row.querySelector('input');
    const speedSelect = row.querySelector('select');
    const removeBtn = row.querySelector('button');

    hpInput.addEventListener('change', (e) => {
      state.botConfigs[idx].hp = Math.max(100, Number(e.target.value) || state.maxHp);
    });
    speedSelect.addEventListener('change', (e) => {
      state.botConfigs[idx].speed = e.target.value;
    });
    removeBtn.addEventListener('click', () => {
      state.botConfigs.splice(idx, 1);
      renderBotConfigList();
    });

    listEl.appendChild(row);
  });
}

function renderHostDashboard(info) {
  document.getElementById('host-room-code').textContent = info.roomCode || '-----';
  document.getElementById('host-matches-badge').textContent = state.uiLang === 'id'
    ? `${info.activeMatches} Pertandingan Aktif`
    : `${info.activeMatches} Active Matches`;

  const speedLabels = {
    easy: I18N[state.uiLang].aiEasy,
    normal: I18N[state.uiLang].aiNormal,
    hard: I18N[state.uiLang].aiHard,
  };

  const tbody = document.getElementById('host-lb-body');
  tbody.innerHTML = '';
  info.leaderboard.forEach((s, idx) => {
    const tr = document.createElement('tr');
    const statusLabel = s.status === 'fighting'
      ? (state.uiLang === 'id' ? '⚔️ Bertanding' : '⚔️ Fighting')
      : (state.uiLang === 'id' ? '⏳ Menunggu' : '⏳ Waiting');
    const botMeta = s.isBot ? ` <small style="color:var(--text-muted)">(HP ${s.botHp} · ${speedLabels[s.botSpeed] || s.botSpeed})</small>` : '';
    const removeHtml = s.isBot ? ` <button type="button" class="secondary-btn small-btn danger-btn" data-remove-bot="${s.id}" style="padding:2px 6px;margin-left:6px;">✕</button>` : '';
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><strong>${s.name}</strong>${botMeta}${removeHtml}</td>
      <td><strong>${s.score}</strong></td>
      <td>${s.wins}/${s.matches}</td>
      <td>${statusLabel}</td>
    `;
    const rmBtn = tr.querySelector('[data-remove-bot]');
    if (rmBtn) {
      rmBtn.addEventListener('click', () => state.hostManager?.removeBot(s.id));
    }
    tbody.appendChild(tr);
  });
}

async function joinLecturerRoom() {
  const name = document.getElementById('input-student-name').value.trim();
  const code = document.getElementById('input-room-code').value.trim().toUpperCase();
  const statusEl = document.getElementById('join-status');

  if (!name || !code) {
    statusEl.textContent = state.uiLang === 'id' ? 'Isi Nama Murid dan Kode Room!' : 'Enter Student Name and Room Code!';
    return;
  }

  statusEl.textContent = state.uiLang === 'id' ? 'Menghubungkan ke Room...' : 'Connecting to Room...';

  try {
    state.clientManager = new ClientRoomManager({
      onJoined: (info) => {
        state.maxHp = info.maxHp;
        state.choicesCount = info.choicesCount;
        document.getElementById('wait-room-badge').textContent = `ROOM: ${info.roomCode}`;
        el.lobbyOverlay.classList.add('hidden');
        enterWaitingRoom();
      },
      onMatchStart: (msg) => startOnlineMatch(msg),
      onMatchUpdate: (msg) => handleOnlineUpdate(msg),
      onMatchEnd: (msg) => handleOnlineEnd(msg),
      onLeaderboard: (lb) => renderStudentLeaderboard(lb),
      onError: (msg) => {
        statusEl.textContent = `Error: ${msg}`;
      },
      onClose: () => {
        stopMatch();
        stopWaitTimer();
        el.waitingOverlay.classList.add('hidden');
        el.lobbyOverlay.classList.remove('hidden');
      },
    });

    await state.clientManager.joinRoom(code, name);
  } catch (err) {
    statusEl.textContent = state.uiLang === 'id'
      ? `Gagal gabung room (${err.message}). Pastikan Kode Room benar.`
      : `Failed to join room (${err.message}).`;
  }
}

function enterWaitingRoom() {
  el.waitingOverlay.classList.remove('hidden');
  state.waitSeconds = 0;
  stopWaitTimer();
  const timerEl = document.getElementById('wait-timer-text');
  const updateTxt = () => {
    timerEl.textContent = state.uiLang === 'id'
      ? `Menunggu lawan di ruang tunggu (${state.waitSeconds}d)`
      : `Waiting for opponent in lobby (${state.waitSeconds}s)`;
  };
  updateTxt();
  state.waitTimerInterval = setInterval(() => {
    state.waitSeconds += 1;
    updateTxt();
  }, 1000);
}

function stopWaitTimer() {
  if (state.waitTimerInterval) {
    clearInterval(state.waitTimerInterval);
    state.waitTimerInterval = null;
  }
}

function renderStudentLeaderboard(lb) {
  const tbody = document.getElementById('student-lb-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  lb.forEach((s, idx) => {
    const tr = document.createElement('tr');
    const statusLabel = s.status === 'fighting' ? '⚔️' : '⏳';
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><strong>${s.name}</strong></td>
      <td><strong>${s.score}</strong></td>
      <td>${statusLabel}</td>
    `;
    tbody.appendChild(tr);
  });
}

function startOnlineMatch(msg) {
  stopWaitTimer();
  el.waitingOverlay.classList.add('hidden');
  el.victoryOverlay.classList.add('hidden');
  stopMatch();
  sound.init();
  sound.playStart();

  state.running = true;
  state.elapsedSec = 0;
  state.maxHp = msg.maxHp;
  state.choicesCount = msg.choicesCount;
  state.onlineMatch = {
    matchId: msg.matchId,
    mySide: msg.yourSide,
    deck: msg.deck,
  };

  state.p1 = createPlayerState('p1', msg.p1.name);
  state.p2 = createPlayerState('p2', msg.p2.name);
  state.p1.maxHp = msg.p1MaxHp || msg.maxHp;
  state.p2.maxHp = msg.p2MaxHp || msg.maxHp;
  state.p1.hp = state.p1.maxHp;
  state.p2.hp = state.p2.maxHp;
  state.p1.char = FIGHTERS.kazuya;
  state.p2.char = FIGHTERS.law;

  el.p1.name.textContent = msg.p1.name.toUpperCase();
  el.p1.sub.textContent = msg.yourSide === 'p1' ? 'YOU' : 'OPPONENT';
  el.p1.spriteImg.src = FIGHTERS.kazuya.idle;

  el.p2.name.textContent = msg.p2.name.toUpperCase();
  el.p2.sub.textContent = msg.yourSide === 'p2' ? 'YOU' : 'OPPONENT';
  el.p2.tagBadge.textContent = 'P2';
  el.p2.panelLabel.textContent = msg.p2.name.toUpperCase();
  el.p2.spriteImg.src = FIGHTERS.law.idle;

  el.p1Panel.classList.toggle('is-opponent-panel', msg.yourSide !== 'p1');
  el.p2Panel.classList.toggle('is-opponent-panel', msg.yourSide !== 'p2');

  el.p1.fighter.classList.remove('is-ko', 'is-dashing', 'is-striking', 'is-hit', 'is-ult-ready');
  el.p2.fighter.classList.remove('is-ko', 'is-dashing', 'is-striking', 'is-hit', 'is-ult-ready');
  el.p1.cooldown.classList.add('hidden');
  el.p2.cooldown.classList.add('hidden');

  updateHud();
  nextQuestion(msg.yourSide);

  // Opponent side displays waiting-for-action status
  const oppSide = msg.yourSide === 'p1' ? 'p2' : 'p1';
  el[oppSide].dirPill.textContent = 'ONLINE';
  el[oppSide].promptHint.textContent = state.uiLang === 'id' ? 'Lawan sedang menjawab...' : 'Opponent answering...';
  el[oppSide].word.textContent = msg[oppSide].name;
  el[oppSide].word.classList.remove('is-sentence');
  el[oppSide].options.innerHTML = '';

  el.matchTimer.textContent = '00:00';
  state.timerInterval = setInterval(() => {
    state.elapsedSec += 1;
    const mins = String(Math.floor(state.elapsedSec / 60)).padStart(2, '0');
    const secs = String(state.elapsedSec % 60).padStart(2, '0');
    el.matchTimer.textContent = `${mins}:${secs}`;
  }, 1000);
}

function handleOnlineUpdate(msg) {
  if (!state.onlineMatch || msg.matchId !== state.onlineMatch.matchId) return;
  state.p1.hp = msg.p1Hp;
  state.p2.hp = msg.p2Hp;
  state[msg.atkSide].ult = msg.mana;
  state[msg.atkSide].combo = msg.combo;

  if (msg.correct && msg.damage > 0) {
    if (msg.isUlt) {
      sound.playUltimate();
      showUltBanner(msg.atkSide === 'p1' ? I18N[state.uiLang].ultP1Name : I18N[state.uiLang].ultP2Name);
    } else {
      sound.playHit(msg.combo);
    }
    triggerCombatAnimations(msg.atkSide, msg.defSide, msg.damage, msg.isUlt, msg.combo, msg.speedTag);
  } else {
    sound.playWrong();
  }
  updateHud();
}

function handleOnlineEnd(msg) {
  if (!state.onlineMatch || msg.matchId !== state.onlineMatch.matchId) return;
  stopMatch();
  const loserSide = msg.winnerSide === 'p1' ? 'p2' : 'p1';
  el[loserSide].fighter.classList.add('is-ko');
  el.p1Panel.classList.remove('is-opponent-panel');
  el.p2Panel.classList.remove('is-opponent-panel');

  sound.playKO();
  setTimeout(() => sound.playVictory(), 450);

  const iWon = msg.winnerSide === state.onlineMatch.mySide;
  document.getElementById('winner-name').textContent = iWon
    ? `${msg.winnerName} (+${msg.pointsEarned} POIN!)`
    : `${msg.winnerName} WINS (+${msg.pointsEarned} PTS)`;

  document.getElementById('btn-rematch').textContent = I18N[state.uiLang].findNextOpponent;
  setTimeout(() => {
    el.victoryOverlay.classList.remove('hidden');
  }, 750);
}
