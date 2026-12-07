// Real-Time Classroom Multiplayer (PeerJS WebRTC)
// Host (Dosen) manages Room Code, Question Deck, Matchmaking (10s anti-rematch), & HP-based Scoring

const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
let peerJsLoaded = false;

async function ensurePeerJs() {
  if (peerJsLoaded && window.Peer) return window.Peer;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PEERJS_CDN;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Failed to load PeerJS'));
    document.head.appendChild(s);
  });
  peerJsLoaded = true;
  return window.Peer;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ==================== LECTURER HOST MANAGER ====================
export class HostRoomManager {
  constructor({ onStateChange, onError }) {
    this.peer = null;
    this.roomCode = '';
    this.roomActive = false;
    this.maxHp = 1000;
    this.choicesCount = 4;
    this.deck = []; // [{ prompt, options, answerIdx }]
    this.students = new Map(); // peerId -> { id, name, conn, score, wins, matches, status, waitStartedAt, lastOpponentId, matchId }
    this.matches = new Map(); // matchId -> { id, p1Id, p2Id, p1Hp, p2Hp, maxHp, finished }
    this.matchLoop = null;
    this.onStateChange = onStateChange || (() => {});
    this.onError = onError || (() => {});
  }

  async createRoom({ deck, maxHp, choicesCount, bots = [] }) {
    await ensurePeerJs();
    this.destroy();

    this.deck = deck;
    this.maxHp = maxHp;
    this.choicesCount = choicesCount;
    this.botCounter = 0;
    this.roomCode = generateRoomCode();
    const peerId = `wfa-room-${this.roomCode}`;

    return new Promise((resolve, reject) => {
      this.peer = new window.Peer(peerId);

      this.peer.on('open', () => {
        this.roomActive = true;
        bots.forEach((b) => this._registerBot(b));
        this.startMatchmakingLoop();
        this.emitState();
        resolve(this.roomCode);
      });

      this.peer.on('connection', (conn) => this.handleStudentConnection(conn));

      this.peer.on('error', (err) => {
        this.onError(err?.message || 'PeerJS Host Error');
        reject(err);
      });
    });
  }

  _registerBot({ hp, speed }) {
    this.botCounter = (this.botCounter || 0) + 1;
    const idx = this.botCounter;
    const botId = `bot-arena-${idx}-${Date.now().toString(36).slice(-3)}`;
    const botHp = Math.max(100, Number(hp) || this.maxHp);
    const botSpeed = ['easy', 'normal', 'hard'].includes(speed) ? speed : 'normal';

    this.students.set(botId, {
      id: botId,
      name: `🤖 AI BOT ${idx}`,
      isBot: true,
      botHp,
      botSpeed,
      conn: null,
      score: 0,
      wins: 0,
      matches: 0,
      status: 'waiting',
      waitStartedAt: Date.now(),
      lastOpponentId: null,
      matchId: null,
    });
    return botId;
  }

  addBot({ hp, speed }) {
    if (!this.roomActive) return null;
    const id = this._registerBot({ hp, speed });
    this.broadcastLeaderboard();
    this.emitState();
    return id;
  }

  removeBot(botId) {
    const s = this.students.get(botId);
    if (!s || !s.isBot) return;
    if (s.matchId) {
      this.handleDisconnectForfeit(botId, s.matchId);
    }
    this.students.delete(botId);
    this.broadcastLeaderboard();
    this.emitState();
  }

  handleStudentConnection(conn) {
    conn.on('data', (msg) => {
      if (!msg || !msg.type) return;

      if (msg.type === 'JOIN') {
        const student = {
          id: conn.peer,
          name: String(msg.name || 'Student').slice(0, 20),
          conn,
          score: 0,
          wins: 0,
          matches: 0,
          status: 'waiting',
          waitStartedAt: Date.now(),
          lastOpponentId: null,
          matchId: null,
        };
        this.students.set(conn.peer, student);
        conn.send({
          type: 'JOIN_OK',
          studentId: conn.peer,
          roomCode: this.roomCode,
          maxHp: this.maxHp,
          choicesCount: this.choicesCount,
        });
        this.broadcastLeaderboard();
        this.emitState();
      } else if (msg.type === 'READY_WAIT') {
        const s = this.students.get(conn.peer);
        if (s && s.status !== 'fighting') {
          s.status = 'waiting';
          s.waitStartedAt = Date.now();
          this.broadcastLeaderboard();
          this.emitState();
        }
      } else if (msg.type === 'ANSWER_ACTION') {
        this.handleMatchAction(conn.peer, msg);
      }
    });

    conn.on('close', () => {
      const s = this.students.get(conn.peer);
      if (s && s.matchId) {
        this.handleDisconnectForfeit(conn.peer, s.matchId);
      }
      this.students.delete(conn.peer);
      this.broadcastLeaderboard();
      this.emitState();
    });
  }

  startMatchmakingLoop() {
    if (this.matchLoop) clearInterval(this.matchLoop);
    this.matchLoop = setInterval(() => {
      if (!this.roomActive) return;
      this.runMatchmaking();
    }, 750);
  }

  runMatchmaking() {
    const now = Date.now();
    const waiting = Array.from(this.students.values())
      .filter((s) => s.status === 'waiting')
      .sort((a, b) => a.waitStartedAt - b.waitStartedAt);

    if (waiting.length < 2) return;

    const paired = new Set();

    for (let i = 0; i < waiting.length; i++) {
      const a = waiting[i];
      if (paired.has(a.id)) continue;

      let chosenIdx = -1;
      for (let j = i + 1; j < waiting.length; j++) {
        const b = waiting[j];
        if (paired.has(b.id)) continue;
        // Bots should only fight human students, never each other
        if (a.isBot && b.isBot) continue;

        const isRecentRematch = a.lastOpponentId === b.id || b.lastOpponentId === a.id;
        if (!isRecentRematch) {
          chosenIdx = j;
          break;
        }

        // Anti-rematch 10s rule: allow rematch only after 10 seconds of waiting
        const aWaited = now - a.waitStartedAt;
        const bWaited = now - b.waitStartedAt;
        if (aWaited >= 10000 && bWaited >= 10000) {
          chosenIdx = j;
          break;
        }
      }

      if (chosenIdx !== -1) {
        const b = waiting[chosenIdx];
        paired.add(a.id);
        paired.add(b.id);
        this.startMatch(a, b);
      }
    }
  }

  startMatch(p1, p2) {
    const matchId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    p1.status = 'fighting';
    p2.status = 'fighting';
    p1.matchId = matchId;
    p2.matchId = matchId;

    const p1MaxHp = p1.isBot ? p1.botHp : this.maxHp;
    const p2MaxHp = p2.isBot ? p2.botHp : this.maxHp;

    const match = {
      id: matchId,
      p1Id: p1.id,
      p2Id: p2.id,
      p1Hp: p1MaxHp,
      p2Hp: p2MaxHp,
      p1MaxHp,
      p2MaxHp,
      maxHp: this.maxHp,
      finished: false,
    };
    this.matches.set(matchId, match);

    const payloadBase = {
      type: 'MATCH_START',
      matchId,
      maxHp: this.maxHp,
      p1MaxHp,
      p2MaxHp,
      choicesCount: this.choicesCount,
      deck: this.deck,
      p1: { id: p1.id, name: p1.name },
      p2: { id: p2.id, name: p2.name },
    };

    if (!p1.isBot && p1.conn) p1.conn.send({ ...payloadBase, yourSide: 'p1' });
    if (!p2.isBot && p2.conn) p2.conn.send({ ...payloadBase, yourSide: 'p2' });

    if (p1.isBot) this.scheduleBotTurn(match, p1, 'p1');
    if (p2.isBot) this.scheduleBotTurn(match, p2, 'p2');

    this.emitState();
  }

  scheduleBotTurn(match, bot, botSide) {
    if (!this.roomActive || match.finished) return;
    const speed = bot.botSpeed || 'normal';
    const speedRanges = {
      easy: [2100, 3200],
      normal: [1300, 2200],
      hard: [800, 1450],
    };
    const [minMs, maxMs] = speedRanges[speed] || speedRanges.normal;
    const delay = minMs + Math.random() * (maxMs - minMs);

    match._botTimer = setTimeout(() => {
      if (!this.roomActive || match.finished) return;
      const acc = speed === 'hard' ? 0.9 : speed === 'normal' ? 0.8 : 0.7;
      const isCorrect = Math.random() < acc;
      const dmg = isCorrect ? (speed === 'hard' ? 125 : speed === 'normal' ? 105 : 85) : 0;

      this.handleMatchAction(bot.id, {
        matchId: match.id,
        correct: isCorrect,
        damage: dmg,
        isUlt: false,
        combo: isCorrect ? 1 : 0,
        speedTag: isCorrect ? 'AI' : '',
        mana: 0,
      });

      if (!match.finished) {
        this.scheduleBotTurn(match, bot, botSide);
      }
    }, delay);
  }

  handleMatchAction(senderId, msg) {
    const match = this.matches.get(msg.matchId);
    if (!match || match.finished) return;

    const isP1 = senderId === match.p1Id;
    const atkSide = isP1 ? 'p1' : 'p2';
    const defSide = isP1 ? 'p2' : 'p1';

    if (msg.correct && msg.damage > 0) {
      if (defSide === 'p1') match.p1Hp = Math.max(0, match.p1Hp - msg.damage);
      else match.p2Hp = Math.max(0, match.p2Hp - msg.damage);
    }

    const p1 = this.students.get(match.p1Id);
    const p2 = this.students.get(match.p2Id);

    const updateMsg = {
      type: 'MATCH_UPDATE',
      matchId: match.id,
      atkSide,
      defSide,
      correct: Boolean(msg.correct),
      damage: msg.damage || 0,
      isUlt: Boolean(msg.isUlt),
      combo: msg.combo || 0,
      speedTag: msg.speedTag || '',
      mana: msg.mana || 0,
      p1Hp: match.p1Hp,
      p2Hp: match.p2Hp,
    };

    if (p1 && !p1.isBot && p1.conn) p1.conn.send(updateMsg);
    if (p2 && !p2.isBot && p2.conn) p2.conn.send(updateMsg);

    if (match.p1Hp <= 0 || match.p2Hp <= 0) {
      const winnerSide = match.p2Hp <= 0 ? 'p1' : 'p2';
      this.finishMatch(match, winnerSide);
    }
  }

  handleDisconnectForfeit(leaverId, matchId) {
    const match = this.matches.get(matchId);
    if (!match || match.finished) return;
    const winnerSide = leaverId === match.p1Id ? 'p2' : 'p1';
    this.finishMatch(match, winnerSide);
  }

  finishMatch(match, winnerSide) {
    match.finished = true;
    if (match._botTimer) {
      clearTimeout(match._botTimer);
      match._botTimer = null;
    }
    const p1 = this.students.get(match.p1Id);
    const p2 = this.students.get(match.p2Id);
    const winner = winnerSide === 'p1' ? p1 : p2;
    const loser = winnerSide === 'p1' ? p2 : p1;
    const winnerHp = winnerSide === 'p1' ? match.p1Hp : match.p2Hp;
    const winnerMaxHp = winnerSide === 'p1' ? (match.p1MaxHp || match.maxHp) : (match.p2MaxHp || match.maxHp);

    // HP-based scoring: full HP = 10 points, proportional down to min 1 point on win
    const pointsEarned = Math.max(1, Math.round((winnerHp / winnerMaxHp) * 10));

    if (winner) {
      winner.score += pointsEarned;
      winner.wins += 1;
      winner.matches += 1;
      winner.status = 'postmatch';
      winner.matchId = null;
      winner.lastOpponentId = loser ? loser.id : null;
    }
    if (loser) {
      loser.matches += 1;
      loser.status = 'postmatch';
      loser.matchId = null;
      loser.lastOpponentId = winner ? winner.id : null;
    }

    const endMsg = {
      type: 'MATCH_END',
      matchId: match.id,
      winnerSide,
      winnerName: winner ? winner.name : 'Winner',
      pointsEarned,
      winnerHp,
      maxHp: match.maxHp,
    };

    if (p1 && !p1.isBot && p1.conn) p1.conn.send(endMsg);
    if (p2 && !p2.isBot && p2.conn) p2.conn.send(endMsg);

    // Bot automatically returns to waiting room to fight next student
    [p1, p2].forEach((s) => {
      if (s && s.isBot) {
        s.status = 'waiting';
        s.waitStartedAt = Date.now();
      }
    });

    this.broadcastLeaderboard();
    this.emitState();
  }

  getLeaderboard() {
    return Array.from(this.students.values())
      .map((s) => ({
        id: s.id,
        name: s.name,
        isBot: Boolean(s.isBot),
        botHp: s.botHp,
        botSpeed: s.botSpeed,
        score: s.score,
        wins: s.wins,
        matches: s.matches,
        status: s.status,
      }))
      .sort((a, b) => b.score - a.score || b.wins - a.wins);
  }

  broadcastLeaderboard() {
    const lb = this.getLeaderboard();
    this.students.forEach((s) => {
      if (s.isBot || !s.conn) return;
      try {
        s.conn.send({ type: 'LEADERBOARD', leaderboard: lb });
      } catch (_) {}
    });
  }

  emitState() {
    this.onStateChange({
      roomCode: this.roomCode,
      roomActive: this.roomActive,
      leaderboard: this.getLeaderboard(),
      activeMatches: Array.from(this.matches.values()).filter((m) => !m.finished).length,
    });
  }

  destroy() {
    this.roomActive = false;
    if (this.matchLoop) {
      clearInterval(this.matchLoop);
      this.matchLoop = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.students.clear();
    this.matches.clear();
  }
}

// ==================== STUDENT CLIENT MANAGER ====================
export class ClientRoomManager {
  constructor({ onJoined, onMatchStart, onMatchUpdate, onMatchEnd, onLeaderboard, onError, onClose }) {
    this.peer = null;
    this.conn = null;
    this.studentId = null;
    this.onJoined = onJoined || (() => {});
    this.onMatchStart = onMatchStart || (() => {});
    this.onMatchUpdate = onMatchUpdate || (() => {});
    this.onMatchEnd = onMatchEnd || (() => {});
    this.onLeaderboard = onLeaderboard || (() => {});
    this.onError = onError || (() => {});
    this.onClose = onClose || (() => {});
  }

  async joinRoom(roomCode, studentName) {
    await ensurePeerJs();
    this.destroy();

    const cleanCode = roomCode.trim().toUpperCase();
    const hostPeerId = `wfa-room-${cleanCode}`;

    return new Promise((resolve, reject) => {
      this.peer = new window.Peer();
      let settled = false;

      this.peer.on('open', () => {
        this.conn = this.peer.connect(hostPeerId, { reliable: true });

        this.conn.on('open', () => {
          this.conn.send({ type: 'JOIN', name: studentName.trim() });
        });

        this.conn.on('data', (msg) => {
          if (!msg || !msg.type) return;
          if (msg.type === 'JOIN_OK') {
            this.studentId = msg.studentId;
            if (!settled) {
              settled = true;
              resolve(msg);
            }
            this.onJoined(msg);
          } else if (msg.type === 'MATCH_START') {
            this.onMatchStart(msg);
          } else if (msg.type === 'MATCH_UPDATE') {
            this.onMatchUpdate(msg);
          } else if (msg.type === 'MATCH_END') {
            this.onMatchEnd(msg);
          } else if (msg.type === 'LEADERBOARD') {
            this.onLeaderboard(msg.leaderboard);
          }
        });

        this.conn.on('close', () => {
          this.onClose();
        });
      });

      this.peer.on('error', (err) => {
        const message = err?.message || 'Could not connect to Room.';
        if (!settled) {
          settled = true;
          reject(new Error(message));
        }
        this.onError(message);
      });
    });
  }

  sendAction(payload) {
    if (this.conn && this.conn.open) {
      this.conn.send({ type: 'ANSWER_ACTION', ...payload });
    }
  }

  sendReadyToWait() {
    if (this.conn && this.conn.open) {
      this.conn.send({ type: 'READY_WAIT' });
    }
  }

  destroy() {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}
