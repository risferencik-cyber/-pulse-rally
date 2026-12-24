var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/shared/protocol.ts
var ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var ROOM_CODE_LENGTH = 5;
var GRACE_PERIOD_MS = 2e4;
var DEFAULT_DIFFICULTY = "classic";
function isDifficulty(value) {
  return value === "classic" || value === "pro";
}
__name(isDifficulty, "isDifficulty");
var otherPlayer = /* @__PURE__ */ __name((id) => id === "p1" ? "p2" : "p1", "otherPlayer");
function normalizeRoomCode(raw) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}
__name(normalizeRoomCode, "normalizeRoomCode");
function isValidRoomCode(code) {
  if (code.length < 4 || code.length > 6) return false;
  for (const char of code) {
    if (!ROOM_CODE_ALPHABET.includes(char)) return false;
  }
  return true;
}
__name(isValidRoomCode, "isValidRoomCode");
function makeRoomCode(random = Math.random) {
  let out = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    out += ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)];
  }
  return out;
}
__name(makeRoomCode, "makeRoomCode");
var isRecord = /* @__PURE__ */ __name((value) => typeof value === "object" && value !== null && !Array.isArray(value), "isRecord");
var isFiniteNumber = /* @__PURE__ */ __name((value) => typeof value === "number" && Number.isFinite(value), "isFiniteNumber");
var isShortString = /* @__PURE__ */ __name((value, max = 128) => typeof value === "string" && value.length > 0 && value.length <= max, "isShortString");
function parseClientMessage(input) {
  if (!isRecord(input)) return { ok: false, error: "Zpr\xE1va mus\xED b\xFDt objekt." };
  const type = input.type;
  switch (type) {
    case "join": {
      if (typeof input.roomCode !== "string") return { ok: false, error: "Chyb\xED k\xF3d m\xEDstnosti." };
      const code = normalizeRoomCode(input.roomCode);
      if (!isValidRoomCode(code)) return { ok: false, error: "Neplatn\xFD k\xF3d m\xEDstnosti." };
      if (input.token !== void 0 && !isShortString(input.token, 128)) {
        return { ok: false, error: "Neplatn\xFD token." };
      }
      return {
        ok: true,
        value: { type: "join", roomCode: code, ...input.token ? { token: input.token } : {} }
      };
    }
    case "ready": {
      if (typeof input.ready !== "boolean") return { ok: false, error: "ready mus\xED b\xFDt boolean." };
      return { ok: true, value: { type: "ready", ready: input.ready } };
    }
    case "difficulty": {
      if (!isDifficulty(input.difficulty)) {
        return { ok: false, error: "Neplatn\xE1 obt\xED\u017Enost." };
      }
      return { ok: true, value: { type: "difficulty", difficulty: input.difficulty } };
    }
    case "swing": {
      if (!isFiniteNumber(input.power) || !isFiniteNumber(input.angle) || !isFiniteNumber(input.clientTime)) {
        return { ok: false, error: "Swing pot\u0159ebuje \u010D\xEDseln\xE9 power, angle a clientTime." };
      }
      if (input.power < -2 || input.power > 3 || Math.abs(input.angle) > 10) {
        return { ok: false, error: "Hodnoty swingu jsou mimo rozsah." };
      }
      if (input.ballId !== void 0 && !isShortString(input.ballId, 64)) {
        return { ok: false, error: "Neplatn\xE9 ballId." };
      }
      if (input.timingOffsetMs !== void 0 && (!isFiniteNumber(input.timingOffsetMs) || Math.abs(input.timingOffsetMs) > 5e3)) {
        return { ok: false, error: "Neplatn\xFD timingOffsetMs." };
      }
      return {
        ok: true,
        value: {
          type: "swing",
          power: input.power,
          angle: input.angle,
          clientTime: input.clientTime,
          ...input.ballId ? { ballId: input.ballId } : {},
          ...input.timingOffsetMs !== void 0 ? { timingOffsetMs: input.timingOffsetMs } : {}
        }
      };
    }
    case "rematch":
      return { ok: true, value: { type: "rematch" } };
    case "ping": {
      if (!isFiniteNumber(input.clientTime) || !isFiniteNumber(input.seq)) {
        return { ok: false, error: "Ping pot\u0159ebuje clientTime a seq." };
      }
      return { ok: true, value: { type: "ping", clientTime: input.clientTime, seq: input.seq } };
    }
    case "leave":
      return { ok: true, value: { type: "leave" } };
    default:
      return { ok: false, error: "Nezn\xE1m\xFD typ zpr\xE1vy." };
  }
}
__name(parseClientMessage, "parseClientMessage");

// src/shared/tournament.ts
var TOURNAMENT_MIN_PLAYERS = 3;
var TOURNAMENT_MAX_PLAYERS = 8;
var TOURNAMENT_GRACE_MS = 6e4;
var TOURNAMENT_TARGET = 7;
var TOURNAMENT_WIN_BY = 2;
var TOURNAMENT_NAME_MAX = 14;
var TOURNAMENT_CLOSE_REPLACED = 4001;
var isRecord2 = /* @__PURE__ */ __name((value) => typeof value === "object" && value !== null && !Array.isArray(value), "isRecord");
var isFiniteNumber2 = /* @__PURE__ */ __name((value) => typeof value === "number" && Number.isFinite(value), "isFiniteNumber");
var isShortString2 = /* @__PURE__ */ __name((value, max = 128) => typeof value === "string" && value.length > 0 && value.length <= max, "isShortString");
function normalizeTournamentCode(raw) {
  return normalizeRoomCode(raw);
}
__name(normalizeTournamentCode, "normalizeTournamentCode");
function isValidTournamentCode(code) {
  return isValidRoomCode(code);
}
__name(isValidTournamentCode, "isValidTournamentCode");
function normalizeNickname(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, TOURNAMENT_NAME_MAX).trim();
}
__name(normalizeNickname, "normalizeNickname");
function isValidNickname(name) {
  return name.length >= 1 && name.length <= TOURNAMENT_NAME_MAX;
}
__name(isValidNickname, "isValidNickname");
function parseTournamentClientMessage(input) {
  if (!isRecord2(input)) return { ok: false, error: "Zpr\xE1va mus\xED b\xFDt objekt." };
  switch (input.type) {
    case "tjoin": {
      if (typeof input.code !== "string") return { ok: false, error: "Chyb\xED k\xF3d turnaje." };
      const code = normalizeTournamentCode(input.code);
      if (!isValidRoomCode(code)) return { ok: false, error: "Neplatn\xFD k\xF3d turnaje." };
      if (input.token !== void 0 && !isShortString2(input.token, 128)) {
        return { ok: false, error: "Neplatn\xFD token." };
      }
      if (input.name !== void 0 && (typeof input.name !== "string" || input.name.length > 64)) {
        return { ok: false, error: "Neplatn\xE1 p\u0159ezd\xEDvka." };
      }
      return {
        ok: true,
        value: {
          type: "tjoin",
          code,
          ...input.name !== void 0 ? { name: String(input.name) } : {},
          ...input.token ? { token: input.token } : {}
        }
      };
    }
    case "tstart":
      return { ok: true, value: { type: "tstart" } };
    case "tswing": {
      if (!isFiniteNumber2(input.power) || !isFiniteNumber2(input.angle) || !isFiniteNumber2(input.clientTime)) {
        return { ok: false, error: "Swing pot\u0159ebuje \u010D\xEDseln\xE9 power, angle a clientTime." };
      }
      if (input.power < -2 || input.power > 3 || Math.abs(input.angle) > 10) {
        return { ok: false, error: "Hodnoty swingu jsou mimo rozsah." };
      }
      if (input.ballId !== void 0 && !isShortString2(input.ballId, 64)) {
        return { ok: false, error: "Neplatn\xE9 ballId." };
      }
      if (input.timingOffsetMs !== void 0 && (!isFiniteNumber2(input.timingOffsetMs) || Math.abs(input.timingOffsetMs) > 5e3)) {
        return { ok: false, error: "Neplatn\xFD timingOffsetMs." };
      }
      return {
        ok: true,
        value: {
          type: "tswing",
          power: input.power,
          angle: input.angle,
          clientTime: input.clientTime,
          ...input.ballId ? { ballId: input.ballId } : {},
          ...input.timingOffsetMs !== void 0 ? { timingOffsetMs: input.timingOffsetMs } : {}
        }
      };
    }
    case "tping": {
      if (!isFiniteNumber2(input.clientTime) || !isFiniteNumber2(input.seq)) {
        return { ok: false, error: "Ping pot\u0159ebuje clientTime a seq." };
      }
      return { ok: true, value: { type: "tping", clientTime: input.clientTime, seq: input.seq } };
    }
    case "tleave":
      return { ok: true, value: { type: "tleave" } };
    default:
      return { ok: false, error: "Nezn\xE1m\xFD typ zpr\xE1vy." };
  }
}
__name(parseTournamentClientMessage, "parseTournamentClientMessage");
function bracketSizeFor(playerCount) {
  return playerCount <= 4 ? 4 : 8;
}
__name(bracketSizeFor, "bracketSizeFor");
var SEED_ORDER = {
  4: [1, 4, 3, 2],
  8: [1, 8, 5, 4, 3, 6, 7, 2]
};
function matchIdFor(round, slot) {
  return `r${round + 1}m${slot + 1}`;
}
__name(matchIdFor, "matchIdFor");
function nextSlotFor(round, slot) {
  return { round: round + 1, slot: Math.floor(slot / 2), side: slot % 2 === 0 ? "a" : "b" };
}
__name(nextSlotFor, "nextSlotFor");
function seedAtPosition(size, position) {
  const order = SEED_ORDER[size];
  return order ? order[position] : position + 1;
}
__name(seedAtPosition, "seedAtPosition");
function createBracket(playerIds) {
  const count = Math.max(2, Math.min(TOURNAMENT_MAX_PLAYERS, playerIds.length));
  const size = bracketSizeFor(count);
  const rounds = Math.log2(size);
  const matches = [];
  const firstRoundMatches = size / 2;
  for (let slot = 0; slot < firstRoundMatches; slot += 1) {
    const seedA = seedAtPosition(size, slot * 2);
    const seedB = seedAtPosition(size, slot * 2 + 1);
    matches.push({
      id: matchIdFor(0, slot),
      round: 0,
      slot,
      a: seedA <= count ? playerIds[seedA - 1] : null,
      b: seedB <= count ? playerIds[seedB - 1] : null,
      scoreA: 0,
      scoreB: 0,
      winner: null,
      loser: null,
      status: "pending",
      walkover: false
    });
  }
  for (let round = 1; round < rounds; round += 1) {
    const perRound = size / 2 ** (round + 1);
    for (let slot = 0; slot < perRound; slot += 1) {
      matches.push({
        id: matchIdFor(round, slot),
        round,
        slot,
        a: null,
        b: null,
        scoreA: 0,
        scoreB: 0,
        winner: null,
        loser: null,
        status: "pending",
        walkover: false
      });
    }
  }
  return { size, rounds, matches };
}
__name(createBracket, "createBracket");
function isFirstRoundBye(match) {
  return match.round === 0 && match.status === "pending" && match.a === null !== (match.b === null);
}
__name(isFirstRoundBye, "isFirstRoundBye");
function findMatch(matches, round, slot) {
  return matches.find((m) => m.round === round && m.slot === slot);
}
__name(findMatch, "findMatch");

// src/game/engine.ts
var MATCH_TARGET = 7;
var MATCH_WIN_BY = 2;
var PERFECT_WINDOW_MS = 55;
var GOOD_WINDOW_MS = 115;
var TIMING_WINDOW_MS = 240;
var TIMEOUT_GRACE_MS = 45;
var REACH_TOLERANCE = 0.62;
var MIN_FLIGHT_MS = 900;
var MAX_FLIGHT_MS = 1600;
var MIN_POWER = 0.2;
var MAX_POWER = 1;
var clamp = /* @__PURE__ */ __name((value, min, max) => Math.min(max, Math.max(min, value)), "clamp");
var lerp = /* @__PURE__ */ __name((a, b, t) => a + (b - a) * t, "lerp");
function normalizePower(raw) {
  if (!Number.isFinite(raw)) return MIN_POWER;
  return clamp(raw, MIN_POWER, MAX_POWER);
}
__name(normalizePower, "normalizePower");
function normalizeAngle(raw) {
  if (!Number.isFinite(raw)) return 0;
  return clamp(raw, -1, 1);
}
__name(normalizeAngle, "normalizeAngle");
var FLIGHT_MULTIPLIER = {
  perfect: 0.88,
  good: 0.95,
  early: 1.08,
  late: 1.08,
  serve: 1,
  miss: 1.12
};
var SPEED_MULTIPLIER = {
  perfect: 1.16,
  good: 1.04,
  early: 0.92,
  late: 0.92,
  serve: 0.96,
  miss: 0.8
};
var powerFactorForQuality = /* @__PURE__ */ __name((quality) => {
  switch (quality) {
    case "perfect":
      return 1.08;
    case "good":
    case "serve":
      return 1;
    case "early":
    case "late":
      return 0.86;
    default:
      return 0.78;
  }
}, "powerFactorForQuality");
function flightDurationFor(power, quality = "good") {
  const p = normalizePower(power);
  const base = lerp(1600, 950, (p - MIN_POWER) / (MAX_POWER - MIN_POWER));
  return Math.round(clamp(base * FLIGHT_MULTIPLIER[quality], MIN_FLIGHT_MS, MAX_FLIGHT_MS));
}
__name(flightDurationFor, "flightDurationFor");
function speedKmhFor(power, quality = "good") {
  const p = normalizePower(power);
  const base = lerp(52, 138, (p - MIN_POWER) / (MAX_POWER - MIN_POWER));
  return Math.round(base * SPEED_MULTIPLIER[quality]);
}
__name(speedKmhFor, "speedKmhFor");
function curveXForAngle(angle) {
  return Number((normalizeAngle(angle) * 0.85).toFixed(3));
}
__name(curveXForAngle, "curveXForAngle");
function spinForAngle(angle, quality, rng = Math.random) {
  const base = normalizeAngle(angle) * 0.65;
  const kick = quality === "perfect" ? (rng() - 0.5) * 0.25 : 0;
  return Number(clamp(base + kick, -1, 1).toFixed(3));
}
__name(spinForAngle, "spinForAngle");
function targetZoneForAngle(angle, rng = Math.random) {
  const aim = curveXForAngle(angle) * 0.95 + (rng() * 2 - 1) * 0.5;
  if (aim < -0.43) return -1;
  if (aim > 0.43) return 1;
  return 0;
}
__name(targetZoneForAngle, "targetZoneForAngle");
function makeBallId(now, rng = Math.random) {
  return `b${now.toString(36)}-${Math.floor(rng() * 16777215).toString(36)}`;
}
__name(makeBallId, "makeBallId");
function buildBall(options) {
  const { from, to, power, angle, quality, rallyCount, now } = options;
  const rng = options.rng ?? Math.random;
  const effectivePower = normalizePower(normalizePower(power) * powerFactorForQuality(quality));
  const flightDurationMs = flightDurationFor(effectivePower, quality);
  return {
    ballId: options.ballId ?? makeBallId(now, rng),
    flightDurationMs,
    startAt: now,
    spin: spinForAngle(angle, quality, rng),
    curveX: curveXForAngle(angle),
    targetZone: targetZoneForAngle(angle, rng),
    rallyCount,
    speedKmh: speedKmhFor(effectivePower, quality),
    from,
    to
  };
}
__name(buildBall, "buildBall");
function qualityLabel(quality, offsetMs = 0) {
  switch (quality) {
    case "perfect":
      return "PERFECT";
    case "good":
      return "GOOD";
    case "early":
      return "TOO EARLY";
    case "late":
      return "LATE";
    case "serve":
      return "SERVIS";
    default:
      return offsetMs < 0 ? "MISSED \xB7 P\u0158\xCDLI\u0160 BRZY" : "MISSED \xB7 POZD\u011A";
  }
}
__name(qualityLabel, "qualityLabel");
function evaluateSwing(offsetMs) {
  const safe = Number.isFinite(offsetMs) ? offsetMs : 9999;
  const abs = Math.abs(safe);
  const base = { offsetMs: safe, absOffsetMs: abs };
  if (abs <= PERFECT_WINDOW_MS) {
    return {
      ...base,
      valid: true,
      quality: "perfect",
      label: "PERFECT",
      sweetSpot: true,
      powerFactor: powerFactorForQuality("perfect")
    };
  }
  if (abs <= GOOD_WINDOW_MS) {
    return {
      ...base,
      valid: true,
      quality: "good",
      label: "GOOD",
      sweetSpot: false,
      powerFactor: powerFactorForQuality("good")
    };
  }
  if (abs <= TIMING_WINDOW_MS) {
    const quality = safe < 0 ? "early" : "late";
    return {
      ...base,
      valid: true,
      quality,
      label: qualityLabel(quality),
      sweetSpot: false,
      powerFactor: powerFactorForQuality(quality)
    };
  }
  return {
    ...base,
    valid: false,
    quality: "miss",
    label: qualityLabel("miss", safe),
    sweetSpot: false,
    powerFactor: powerFactorForQuality("miss")
  };
}
__name(evaluateSwing, "evaluateSwing");
function missReasonForSwing(offsetMs) {
  return offsetMs < 0 ? "early" : "late";
}
__name(missReasonForSwing, "missReasonForSwing");
function landingXFor(ball) {
  return clamp(clamp(ball.targetZone, -1, 1) + clamp(ball.curveX, -1, 1) * 0.22, -1.15, 1.15);
}
__name(landingXFor, "landingXFor");
function paddleXForAngle(angle) {
  return normalizeAngle(angle);
}
__name(paddleXForAngle, "paddleXForAngle");
function evaluateReturn(offsetMs, angle, ball, difficulty = DEFAULT_DIFFICULTY) {
  const timing = evaluateSwing(offsetMs);
  const landingX = landingXFor(ball);
  const lateralError = Math.abs(paddleXForAngle(angle) - landingX);
  const reached = difficulty === "classic" ? true : lateralError <= REACH_TOLERANCE;
  if (!timing.valid || reached) {
    return { ...timing, reached, landingX, lateralError };
  }
  return {
    ...timing,
    valid: false,
    quality: "miss",
    label: "MISSED \xB7 MIMO",
    sweetSpot: false,
    powerFactor: powerFactorForQuality("miss"),
    reached,
    landingX,
    lateralError
  };
}
__name(evaluateReturn, "evaluateReturn");
function missReasonForReturn(evaluation) {
  if (evaluation.absOffsetMs > TIMING_WINDOW_MS) return missReasonForSwing(evaluation.offsetMs);
  return "wide";
}
__name(missReasonForReturn, "missReasonForReturn");
function awardPoint(scores, scorer, target = MATCH_TARGET, winBy = MATCH_WIN_BY) {
  const next = { ...scores, [scorer]: scores[scorer] + 1 };
  const other = otherPlayer(scorer);
  const matchOver = next[scorer] >= target && next[scorer] - next[other] >= winBy;
  return { scores: next, winner: matchOver ? scorer : null };
}
__name(awardPoint, "awardPoint");
function serverForScore(scores, target = MATCH_TARGET, firstServer = "p1") {
  const deuce = scores.p1 >= target - 1 && scores.p2 >= target - 1;
  const total = scores.p1 + scores.p2;
  const switches = deuce ? total : Math.floor(total / 2);
  const first = switches % 2 === 0 ? firstServer : otherPlayer(firstServer);
  return first;
}
__name(serverForScore, "serverForScore");

// src/game/roomCore.ts
var newStats = /* @__PURE__ */ __name(() => ({
  points: 0,
  hits: 0,
  sweetSpots: 0,
  misses: 0,
  maxSpeedKmh: 0
}), "newStats");
var freshStats = /* @__PURE__ */ __name(() => ({ p1: newStats(), p2: newStats() }), "freshStats");
function makeToken() {
  const bytes = new Uint8Array(18);
  const cryptoApi = typeof crypto !== "undefined" ? crypto : void 0;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}
__name(makeToken, "makeToken");
var RoomCore = class {
  static {
    __name(this, "RoomCore");
  }
  code;
  sink;
  now;
  rng;
  graceMs;
  pointEndDelayMs;
  target;
  winBy;
  initialized = false;
  closed = false;
  createdAt = 0;
  p1 = null;
  p2 = null;
  phase = "pairing";
  scores = { p1: 0, p2: 0 };
  serverId = "p1";
  difficulty = DEFAULT_DIFFICULTY;
  rallyCount = 0;
  longestRally = 0;
  ball = null;
  lastPoint = null;
  winner = null;
  walkover = false;
  rematchVotes = [];
  paused = false;
  stats = freshStats();
  pendingBall = null;
  pointEndTimer = null;
  disconnectTimers = {};
  connToPlayer = /* @__PURE__ */ new Map();
  constructor(code, sink, deps = {}) {
    this.code = code;
    this.sink = sink;
    this.now = deps.now ?? (() => Date.now());
    this.rng = deps.rng ?? Math.random;
    this.graceMs = deps.graceMs ?? GRACE_PERIOD_MS;
    this.pointEndDelayMs = deps.pointEndDelayMs ?? 1900;
    this.target = deps.target ?? MATCH_TARGET;
    this.winBy = deps.winBy ?? MATCH_WIN_BY;
  }
  get isInitialized() {
    return this.initialized;
  }
  get isClosed() {
    return this.closed;
  }
  /** Creates (or returns) the host reservation. Called from POST /api/rooms. */
  init(now = this.now()) {
    if (this.initialized && this.p1) {
      return { code: this.code, hostToken: this.p1.token };
    }
    this.createdAt = now;
    this.p1 = {
      id: "p1",
      token: makeToken(),
      connected: false,
      ready: false,
      connId: null
    };
    this.initialized = true;
    return { code: this.code, hostToken: this.p1.token };
  }
  /**
   * Restores only the host reservation after a Durable Object restart.
   * Live match state is intentionally ephemeral: connected phones reconnect
   * through the grace period while the room object is alive.
   */
  restoreHost(hostToken, createdAt) {
    if (this.initialized) return;
    this.createdAt = createdAt;
    this.p1 = {
      id: "p1",
      token: hostToken,
      connected: false,
      ready: false,
      connId: null
    };
    this.initialized = true;
  }
  player(id) {
    return id === "p1" ? this.p1 : this.p2;
  }
  playerInfo(id) {
    const player = this.player(id);
    if (!player) return null;
    return { id: player.id, connected: player.connected, ready: player.ready };
  }
  bothConnected() {
    return Boolean(this.p1?.connected && this.p2?.connected);
  }
  getState(now = this.now()) {
    const p1 = this.playerInfo("p1") ?? { id: "p1", connected: false, ready: false };
    return {
      code: this.code,
      phase: this.phase,
      players: { p1, p2: this.playerInfo("p2") },
      scores: { ...this.scores },
      serverId: this.serverId,
      target: this.target,
      winBy: this.winBy,
      difficulty: this.difficulty,
      rallyCount: this.rallyCount,
      longestRally: this.longestRally,
      ball: this.ball ? { ...this.ball } : null,
      lastPoint: this.lastPoint ? { ...this.lastPoint } : null,
      winner: this.winner,
      walkover: this.walkover,
      rematchVotes: [...this.rematchVotes],
      paused: this.paused,
      stats: { p1: { ...this.stats.p1 }, p2: { ...this.stats.p2 } },
      serverTime: now,
      createdAt: this.createdAt
    };
  }
  /* --------------------------------- output --------------------------------- */
  sendError(connId, code, message) {
    this.sink.sendConn(connId, { type: "error", code, message });
  }
  broadcastState() {
    this.sink.broadcast({ type: "state", state: this.getState() });
  }
  cancelPendingBall() {
    if (!this.pendingBall) return;
    this.sink.clearTimer(this.pendingBall.timer);
    this.pendingBall = null;
  }
  clearPointEndTimer() {
    if (this.pointEndTimer !== null) {
      this.sink.clearTimer(this.pointEndTimer);
      this.pointEndTimer = null;
    }
  }
  clearDisconnectTimer(playerId) {
    const timer = this.disconnectTimers[playerId];
    if (timer !== void 0) {
      this.sink.clearTimer(timer);
      delete this.disconnectTimers[playerId];
    }
  }
  /* ---------------------------------- join ---------------------------------- */
  /**
   * Binds a transport connection to a player slot.
   * Player 1 is reserved for the host token created by init().
   */
  join(connId, token, now = this.now()) {
    if (this.closed) {
      return { ok: false, code: "ROOM_CLOSED", message: "M\xEDstnost u\u017E byla uzav\u0159ena." };
    }
    if (!this.initialized || !this.p1) {
      return { ok: false, code: "ROOM_NOT_FOUND", message: "M\xEDstnost neexistuje." };
    }
    let player = null;
    if (token) {
      if (this.p1.token === token) player = this.p1;
      else if (this.p2 && this.p2.token === token) player = this.p2;
    }
    if (!player) {
      if (this.p2) {
        return { ok: false, code: "ROOM_FULL", message: "Kurt je obsazen\xFD. Pou\u017Eij nov\xFD k\xF3d." };
      }
      this.p2 = {
        id: "p2",
        token: makeToken(),
        connected: true,
        ready: false,
        connId
      };
      player = this.p2;
    }
    if (player.connId && player.connId !== connId) {
      const oldConn = player.connId;
      this.connToPlayer.delete(oldConn);
      this.sink.sendConn(oldConn, {
        type: "session_replaced",
        message: "Toto za\u0159\xEDzen\xED se p\u0159ipojilo znovu v jin\xE9 kart\u011B."
      });
    }
    player.connId = connId;
    player.connected = true;
    this.connToPlayer.set(connId, player.id);
    this.clearDisconnectTimer(player.id);
    if (this.phase === "ready_check" || this.phase === "pairing") player.ready = false;
    if (this.pendingBall && this.pendingBall.receiver === player.id) {
      this.cancelPendingBall();
      this.ball = null;
      this.phase = "serve";
      this.serverId = otherPlayer(player.id);
      this.paused = true;
    }
    if (this.paused && this.bothConnected() && this.phase !== "point_end") {
      this.paused = false;
    }
    if (this.phase === "pairing" && this.p2 && this.p2.connected) {
      this.enterReadyCheck(true);
      this.paused = false;
    }
    this.sink.sendConn(connId, {
      type: "welcome",
      you: player.id,
      token: player.token,
      state: this.getState(now),
      serverTime: now
    });
    this.broadcastState();
    return { ok: true, playerId: player.id, token: player.token, state: this.getState(now) };
  }
  /* --------------------------------- phases --------------------------------- */
  enterReadyCheck(resetMatch) {
    this.cancelPendingBall();
    this.clearPointEndTimer();
    this.phase = "ready_check";
    this.paused = false;
    this.ball = null;
    this.lastPoint = null;
    this.winner = null;
    this.walkover = false;
    this.rematchVotes = [];
    this.rallyCount = 0;
    if (this.p1) this.p1.ready = false;
    if (this.p2) this.p2.ready = false;
    if (resetMatch) {
      this.scores = { p1: 0, p2: 0 };
      this.stats = freshStats();
      this.longestRally = 0;
      this.serverId = "p1";
    }
  }
  startMatch(now) {
    this.cancelPendingBall();
    this.clearPointEndTimer();
    this.scores = { p1: 0, p2: 0 };
    this.stats = freshStats();
    this.longestRally = 0;
    this.rallyCount = 0;
    this.serverId = "p1";
    this.ball = null;
    this.lastPoint = null;
    this.winner = null;
    this.walkover = false;
    this.rematchVotes = [];
    this.paused = false;
    this.phase = "serve";
    void now;
  }
  setReady(connId, ready, now) {
    const playerId = this.connToPlayer.get(connId);
    const player = playerId ? this.player(playerId) : null;
    if (!player || this.phase !== "ready_check") return;
    player.ready = ready;
    if (this.p1?.connected && this.p2?.connected && this.p1.ready && this.p2.ready) {
      this.startMatch(now);
    }
    this.broadcastState();
  }
  /** Only the host picks the difficulty, and only before the match starts. */
  setDifficulty(connId, difficulty) {
    const playerId = this.connToPlayer.get(connId);
    if (playerId !== "p1") return;
    if (this.phase !== "ready_check" && this.phase !== "pairing") return;
    if (this.difficulty === difficulty) return;
    this.difficulty = difficulty;
    if (this.p1) this.p1.ready = false;
    if (this.p2) this.p2.ready = false;
    this.broadcastState();
  }
  requestRematch(connId) {
    const playerId = this.connToPlayer.get(connId);
    if (!playerId || this.phase !== "match_over" || this.closed) return;
    if (!this.rematchVotes.includes(playerId)) this.rematchVotes.push(playerId);
    if (this.p1?.connected && this.p2?.connected && this.rematchVotes.includes("p1") && this.rematchVotes.includes("p2")) {
      this.enterReadyCheck(true);
      this.broadcastState();
      return;
    }
    this.broadcastState();
  }
  /* ---------------------------------- ball ---------------------------------- */
  schedulePendingBall(ball, arrivalAt, now) {
    this.cancelPendingBall();
    const receiver = ball.to;
    const timer = this.sink.setTimer(() => {
      const pending = this.pendingBall;
      if (!pending || pending.ball.ballId !== ball.ballId) return;
      const receiverPlayer = this.player(receiver);
      if (!receiverPlayer?.connected || !this.bothConnected()) return;
      this.pendingBall = null;
      this.timeoutMiss(receiver, ball, now);
    }, Math.max(10, arrivalAt + TIMING_WINDOW_MS + TIMEOUT_GRACE_MS - now));
    this.pendingBall = { ball, arrivalAt, receiver, timer };
  }
  launchServe(serverId, power, angle, now) {
    const receiver = otherPlayer(serverId);
    const sender = this.player(serverId);
    const ball = buildBall({
      from: serverId,
      to: receiver,
      power,
      angle,
      quality: "serve",
      rallyCount: 1,
      now,
      rng: this.rng
    });
    this.phase = "rally";
    this.rallyCount = 1;
    this.ball = ball;
    this.lastPoint = null;
    this.paused = false;
    this.longestRally = Math.max(this.longestRally, 1);
    if (sender) this.stats[serverId].hits += 1;
    this.stats[serverId].maxSpeedKmh = Math.max(this.stats[serverId].maxSpeedKmh, ball.speedKmh);
    const arrivalAt = now + ball.flightDurationMs;
    this.schedulePendingBall(ball, arrivalAt, now);
    this.sink.sendPlayer(serverId, {
      type: "swing_result",
      accepted: true,
      quality: "serve",
      label: "SERVIS",
      speedKmh: ball.speedKmh,
      ball
    });
    this.sink.sendPlayer(receiver, { type: "incoming_ball", ball });
    this.broadcastState();
  }
  handleSwing(playerId, message, now) {
    const player = this.player(playerId);
    if (!player || this.closed) return;
    const connId = player.connId;
    if (!connId) return;
    const power = normalizePower(message.power);
    const angle = normalizeAngle(message.angle);
    if (this.paused) {
      this.sink.sendConn(connId, { type: "swing_result", accepted: false, quality: "miss", label: "\u010CEK\xC1 SE NA SOUPE\u0158E" });
      return;
    }
    if (!this.bothConnected()) return;
    if (this.phase === "serve") {
      if (playerId !== this.serverId) {
        this.sink.sendConn(connId, { type: "swing_result", accepted: false, quality: "serve", label: "SOUPE\u0158 SERV\xCDRUJE" });
        return;
      }
      this.launchServe(playerId, power, angle, now);
      return;
    }
    if (this.phase !== "rally" || !this.pendingBall) return;
    const pending = this.pendingBall;
    if (pending.receiver !== playerId) {
      this.sink.sendConn(connId, { type: "swing_result", accepted: false, quality: "miss", label: "M\xCD\u010C JE NA DRUH\xC9 STRAN\u011A" });
      return;
    }
    const offsetMs = message.timingOffsetMs !== void 0 && Number.isFinite(message.timingOffsetMs) ? message.timingOffsetMs : now - pending.arrivalAt;
    const evaluation = evaluateReturn(offsetMs, angle, pending.ball, this.difficulty);
    this.cancelPendingBall();
    if (!evaluation.valid) {
      this.registerMiss(playerId, pending.ball, evaluation.quality, evaluation.label, now, missReasonForReturn(evaluation));
      return;
    }
    const receiver = otherPlayer(playerId);
    const newBall = buildBall({
      from: playerId,
      to: receiver,
      power,
      angle,
      quality: evaluation.quality,
      rallyCount: pending.ball.rallyCount + 1,
      now,
      rng: this.rng
    });
    const arrivalAt = now + newBall.flightDurationMs;
    this.stats[playerId].hits += 1;
    if (evaluation.sweetSpot) this.stats[playerId].sweetSpots += 1;
    this.stats[playerId].maxSpeedKmh = Math.max(this.stats[playerId].maxSpeedKmh, newBall.speedKmh);
    this.rallyCount = newBall.rallyCount;
    this.longestRally = Math.max(this.longestRally, this.rallyCount);
    this.ball = newBall;
    this.schedulePendingBall(newBall, arrivalAt, now);
    this.sink.sendPlayer(playerId, {
      type: "swing_result",
      accepted: true,
      quality: evaluation.quality,
      label: evaluation.label,
      offsetMs,
      speedKmh: newBall.speedKmh,
      ball: newBall
    });
    const hitMessage = {
      type: "hit",
      by: playerId,
      quality: evaluation.quality,
      label: evaluation.label,
      offsetMs,
      speedKmh: newBall.speedKmh,
      rallyCount: newBall.rallyCount
    };
    this.sink.broadcast(hitMessage);
    this.sink.sendPlayer(receiver, { type: "incoming_ball", ball: newBall });
    this.broadcastState();
  }
  timeoutMiss(receiver, ball, _now) {
    if (this.phase !== "rally" || this.closed) return;
    this.registerMiss(receiver, ball, "miss", "MISSED", this.now(), "timeout");
  }
  registerMiss(loser, missedBall, quality, label, now, reason) {
    const winner = otherPlayer(loser);
    const resolved = awardPoint(this.scores, winner, this.target, this.winBy);
    this.scores = resolved.scores;
    this.stats[winner].points += 1;
    this.stats[loser].misses += 1;
    this.rallyCount = missedBall.rallyCount;
    this.ball = null;
    this.lastPoint = {
      winner,
      loser,
      reason,
      quality,
      label,
      rallyCount: missedBall.rallyCount,
      speedKmh: missedBall.speedKmh,
      at: now
    };
    this.pendingBall = null;
    this.clearPointEndTimer();
    if (resolved.winner) {
      this.winner = resolved.winner;
      this.walkover = false;
      this.phase = "match_over";
      this.paused = false;
      this.rematchVotes = [];
      this.sink.broadcast({ type: "point_end", winner, loser, state: this.getState(now) });
      this.sink.broadcast({ type: "match_over", winner: resolved.winner, walkover: false, state: this.getState(now) });
      return;
    }
    this.phase = "point_end";
    this.paused = !this.bothConnected();
    this.pointEndTimer = this.sink.setTimer(() => {
      this.pointEndTimer = null;
      if (this.phase !== "point_end") return;
      const tickNow = this.now();
      this.phase = "serve";
      this.serverId = serverForScore(this.scores, this.target, "p1");
      this.rallyCount = 0;
      this.ball = null;
      this.paused = !this.bothConnected();
      this.broadcastState();
      void tickNow;
    }, this.pointEndDelayMs);
    this.sink.broadcast({ type: "point_end", winner, loser, state: this.getState(now) });
    this.broadcastState();
  }
  /** Public for tests: forces the currently pending ball to time out. */
  forceTimeout(now = this.now()) {
    if (!this.pendingBall || this.phase !== "rally") return;
    const pending = this.pendingBall;
    this.cancelPendingBall();
    this.registerMiss(pending.receiver, pending.ball, "miss", "MISSED", now, "timeout");
  }
  /* ------------------------------- disconnect ------------------------------- */
  disconnect(connId, graceMs = this.graceMs, now = this.now()) {
    const playerId = this.connToPlayer.get(connId);
    if (!playerId) return;
    this.connToPlayer.delete(connId);
    const player = this.player(playerId);
    if (!player || player.connId !== connId) return;
    player.connected = false;
    player.connId = null;
    player.ready = false;
    this.clearDisconnectTimer(playerId);
    this.rematchVotes = this.rematchVotes.filter((id) => id !== playerId);
    if (this.pendingBall) {
      this.cancelPendingBall();
      this.ball = null;
      this.rallyCount = 0;
      this.serverId = otherPlayer(playerId);
      this.phase = "serve";
    } else if (this.phase === "rally") {
      this.ball = null;
      this.rallyCount = 0;
      this.serverId = otherPlayer(playerId);
      this.phase = "serve";
    }
    if (this.phase === "serve" || this.phase === "ready_check" || this.phase === "point_end") {
      this.paused = true;
    }
    this.broadcastState();
    if (this.phase === "match_over" || this.closed) return;
    if (graceMs <= 0) {
      this.finalizeDisconnect(playerId, now);
      return;
    }
    this.disconnectTimers[playerId] = this.sink.setTimer(() => {
      delete this.disconnectTimers[playerId];
      this.finalizeDisconnect(playerId, this.now());
    }, graceMs);
  }
  finalizeDisconnect(playerId, now) {
    if (this.closed) return;
    const player = this.player(playerId);
    if (!player || player.connected) return;
    const otherId = otherPlayer(playerId);
    const other = this.player(otherId);
    const otherThere = Boolean(other?.connected);
    if (this.phase === "pairing") return;
    if (this.phase === "match_over") return;
    if (this.phase === "ready_check") {
      this.cancelPendingBall();
      this.clearPointEndTimer();
      this.ball = null;
      this.paused = false;
      if (playerId === "p2") {
        this.p2 = null;
        this.phase = "pairing";
        this.rematchVotes = [];
        this.broadcastState();
      } else {
        if (otherThere) {
          this.sink.sendPlayer(otherId, {
            type: "room_closed",
            message: "Hostitel opustil kurt. Vytvo\u0159 nov\xFD a po\u0161li nov\xFD k\xF3d."
          });
        }
        this.closed = true;
        if (this.p2) {
          this.p2.connected = false;
          this.p2.connId = null;
        }
      }
      return;
    }
    this.cancelPendingBall();
    this.clearPointEndTimer();
    this.ball = null;
    this.paused = false;
    this.phase = "match_over";
    this.winner = otherId;
    this.walkover = true;
    this.rematchVotes = [];
    this.lastPoint = {
      winner: otherId,
      loser: playerId,
      reason: "quit",
      quality: "miss",
      label: "SOUPE\u0158 SE ODPOJIL",
      rallyCount: this.rallyCount,
      speedKmh: 0,
      at: now
    };
    const state = this.getState(now);
    this.broadcastState();
    if (otherThere) this.sink.sendPlayer(otherId, { type: "match_over", winner: otherId, walkover: true, state });
  }
  /* ------------------------------- dispatching ------------------------------- */
  handleMessage(connId, message, now = this.now()) {
    if (message.type === "join") {
      if (message.roomCode !== this.code) {
        this.sendError(connId, "ROOM_NOT_FOUND", "K\xF3d m\xEDstnosti nesouhlas\xED.");
        return;
      }
      const result = this.join(connId, message.token, now);
      if (!result.ok) this.sendError(connId, result.code, result.message);
      return;
    }
    const playerId = this.connToPlayer.get(connId);
    if (!playerId) {
      this.sendError(connId, "INVALID_JOIN", "Nejd\u0159\xEDv se p\u0159ipoj do m\xEDstnosti.");
      return;
    }
    switch (message.type) {
      case "ping":
        this.sink.sendConn(connId, {
          type: "pong",
          clientTime: message.clientTime,
          seq: message.seq,
          serverTime: now
        });
        break;
      case "ready":
        this.setReady(connId, message.ready, now);
        break;
      case "difficulty":
        this.setDifficulty(connId, message.difficulty);
        break;
      case "swing":
        this.handleSwing(playerId, message, now);
        break;
      case "rematch":
        this.requestRematch(connId);
        break;
      case "leave":
        this.disconnect(connId, 0, now);
        break;
      default:
        break;
    }
  }
};

// worker/room.ts
var MAX_FRAME_BYTES = 4096;
var CLOSE_REPLACED = 4001;
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}
__name(json, "json");
var RoomDO = class {
  static {
    __name(this, "RoomDO");
  }
  ctx;
  core = null;
  connections = /* @__PURE__ */ new Map();
  nextConnId = 1;
  restoreChecked = false;
  constructor(ctx, _env) {
    this.ctx = ctx;
  }
  makeSink() {
    return {
      sendConn: /* @__PURE__ */ __name((connId, message) => this.sendConn(connId, message), "sendConn"),
      sendPlayer: /* @__PURE__ */ __name((playerId, message) => {
        for (const conn of this.connections.values()) {
          if (conn.playerId === playerId) {
            this.send(conn, message);
            break;
          }
        }
      }, "sendPlayer"),
      broadcast: /* @__PURE__ */ __name((message) => {
        for (const conn of this.connections.values()) {
          if (conn.playerId) this.send(conn, message);
        }
      }, "broadcast"),
      setTimer: /* @__PURE__ */ __name((callback, delayMs) => setTimeout(callback, delayMs), "setTimer"),
      clearTimer: /* @__PURE__ */ __name((handle) => clearTimeout(handle), "clearTimer")
    };
  }
  async ensureCore(code) {
    if (!this.core) {
      this.core = new RoomCore(code, this.makeSink(), { now: /* @__PURE__ */ __name(() => Date.now(), "now") });
    }
    if (!this.restoreChecked && !this.core.isInitialized) {
      this.restoreChecked = true;
      const meta = await this.ctx.storage.get("meta");
      if (meta) this.core.restoreHost(meta.hostToken, meta.createdAt);
    }
    return this.core;
  }
  async fetch(request) {
    const url = new URL(request.url);
    const code = normalizeRoomCode(url.searchParams.get("room") ?? url.searchParams.get("code") ?? "");
    if (!isValidRoomCode(code)) return json({ error: "INVALID_ROOM" }, 400);
    if (url.pathname === "/init" && request.method === "POST") {
      return this.handleInit(code);
    }
    if (url.pathname === "/ws") {
      if ((request.headers.get("Upgrade") ?? "").toLowerCase() !== "websocket") {
        return json({ error: "UPGRADE_REQUIRED" }, 426);
      }
      const core = await this.ensureCore(code);
      if (!core.isInitialized) return json({ error: "ROOM_NOT_FOUND" }, 404);
      return this.handleWebSocket(core);
    }
    if (url.pathname === "/exists" && request.method === "GET") {
      const core = await this.ensureCore(code);
      return json({ exists: core.isInitialized && !core.isClosed });
    }
    return json({ error: "NOT_FOUND" }, 404);
  }
  async handleInit(code) {
    const core = await this.ensureCore(code);
    if (core.isInitialized || core.isClosed) return json({ error: "EXISTS" }, 409);
    const existing = await this.ctx.storage.get("meta");
    if (existing) return json({ error: "EXISTS" }, 409);
    const { hostToken } = core.init();
    const meta = { hostToken, createdAt: core.getState().createdAt };
    await this.ctx.storage.put("meta", meta);
    return json({ code, hostToken, createdAt: meta.createdAt }, 201);
  }
  handleWebSocket(core) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const conn = { id: `c${this.nextConnId++}`, ws: server, playerId: null };
    this.connections.set(conn.id, conn);
    server.addEventListener("message", (event) => this.onMessage(core, conn, event.data));
    server.addEventListener("close", () => this.onClose(conn));
    server.addEventListener("error", () => this.onClose(conn));
    return new Response(null, { status: 101, webSocket: client });
  }
  send(conn, message) {
    if (conn.ws.readyState !== 1) return;
    try {
      conn.ws.send(JSON.stringify(message));
    } catch {
      this.onClose(conn);
    }
  }
  sendConn(connId, message) {
    const conn = this.connections.get(connId);
    if (!conn) return;
    this.send(conn, message);
    if (message.type === "session_replaced") {
      conn.playerId = null;
      this.connections.delete(conn.id);
      try {
        conn.ws.close(CLOSE_REPLACED, "session_replaced");
      } catch {
      }
    }
  }
  onClose(conn) {
    if (!this.connections.delete(conn.id)) return;
    conn.playerId = null;
    this.core?.disconnect(conn.id);
  }
  onMessage(core, conn, raw) {
    if (typeof raw !== "string") {
      this.send(conn, { type: "error", code: "BAD_MESSAGE", message: "O\u010Dek\xE1v\xE1m textov\xFD JSON." });
      return;
    }
    if (raw.length === 0 || raw.length > MAX_FRAME_BYTES) {
      this.send(conn, { type: "error", code: "BAD_MESSAGE", message: "Zpr\xE1va je pr\xE1zdn\xE1 nebo p\u0159\xEDli\u0161 dlouh\xE1." });
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.send(conn, { type: "error", code: "BAD_MESSAGE", message: "Neplatn\xFD JSON." });
      return;
    }
    const validation = parseClientMessage(parsed);
    if (!validation.ok) {
      this.send(conn, { type: "error", code: "BAD_MESSAGE", message: validation.error });
      return;
    }
    const message = validation.value;
    if (message.type === "join") {
      if (message.roomCode !== core.code) {
        this.send(conn, { type: "error", code: "ROOM_NOT_FOUND", message: "K\xF3d m\xEDstnosti nesouhlas\xED." });
        return;
      }
      const result = core.join(conn.id, message.token);
      if (result.ok) {
        conn.playerId = result.playerId;
      } else {
        this.send(conn, { type: "error", code: result.code, message: result.message });
      }
      return;
    }
    if (!conn.playerId) {
      this.send(conn, { type: "error", code: "INVALID_JOIN", message: "Nejd\u0159\xEDv se p\u0159ipoj do m\xEDstnosti." });
      return;
    }
    core.handleMessage(conn.id, message);
  }
};

// src/game/tournamentCore.ts
var otherSide = /* @__PURE__ */ __name((side) => side === "a" ? "b" : "a", "otherSide");
var sideToRoomPlayer = /* @__PURE__ */ __name((side) => side === "a" ? "p1" : "p2", "sideToRoomPlayer");
var roomPlayerToSide = /* @__PURE__ */ __name((id) => id === "p1" ? "a" : "b", "roomPlayerToSide");
function makeToken2() {
  const bytes = new Uint8Array(18);
  const cryptoApi = typeof crypto !== "undefined" ? crypto : void 0;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}
__name(makeToken2, "makeToken");
var TournamentCore = class {
  static {
    __name(this, "TournamentCore");
  }
  code;
  sink;
  now;
  rng;
  graceMs;
  pointEndDelayMs;
  nextMatchDelayMs;
  target;
  winBy;
  onPersist;
  initialized = false;
  closed = false;
  createdAt = 0;
  hostToken = null;
  hostId = null;
  phase = "lobby";
  nextPlayerSeq = 1;
  players = [];
  connToPlayer = /* @__PURE__ */ new Map();
  disconnectTimers = /* @__PURE__ */ new Map();
  matches = [];
  bracketSize = 0;
  rounds = 0;
  currentMatchId = null;
  championId = null;
  active = null;
  nextMatchTimer = null;
  constructor(code, sink, deps = {}) {
    this.code = code;
    this.sink = sink;
    this.now = deps.now ?? (() => Date.now());
    this.rng = deps.rng ?? Math.random;
    this.graceMs = deps.graceMs ?? TOURNAMENT_GRACE_MS;
    this.pointEndDelayMs = deps.pointEndDelayMs ?? 1900;
    this.nextMatchDelayMs = deps.nextMatchDelayMs ?? 4e3;
    this.target = deps.target ?? TOURNAMENT_TARGET;
    this.winBy = deps.winBy ?? TOURNAMENT_WIN_BY;
    this.onPersist = deps.onPersist ?? null;
  }
  get isInitialized() {
    return this.initialized;
  }
  get isClosed() {
    return this.closed;
  }
  /** True while at least one player is still attached (used before dropping storage). */
  get connectedCount() {
    return this.players.filter((p) => p.connected).length;
  }
  /* ------------------------------ lifecycle ------------------------------ */
  /** Creates the host reservation. Called from POST /api/tournaments. */
  init(now = this.now()) {
    if (!this.initialized) {
      this.createdAt = now;
      this.hostToken = makeToken2();
      this.initialized = true;
      this.phase = "lobby";
      this.persist();
    }
    return { code: this.code, hostToken: this.hostToken };
  }
  snapshot() {
    return {
      code: this.code,
      createdAt: this.createdAt,
      hostToken: this.hostToken,
      hostId: this.hostId,
      phase: this.phase,
      nextPlayerSeq: this.nextPlayerSeq,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        token: p.token,
        isHost: p.isHost,
        withdrawn: p.withdrawn,
        joinedAt: p.joinedAt
      })),
      matches: this.matches.map((m) => ({ ...m })),
      bracketSize: this.bracketSize,
      rounds: this.rounds,
      currentMatchId: this.currentMatchId,
      championId: this.championId,
      target: this.target,
      winBy: this.winBy
    };
  }
  /** Restores saved state after a Durable Object eviction. Nobody is connected yet. */
  restore(snapshot) {
    if (this.initialized) return;
    this.createdAt = snapshot.createdAt;
    this.hostToken = snapshot.hostToken;
    this.hostId = snapshot.hostId;
    this.phase = snapshot.phase;
    this.nextPlayerSeq = snapshot.nextPlayerSeq;
    this.players = snapshot.players.map((p) => ({ ...p, connected: false, connId: null }));
    this.matches = snapshot.matches.map((m) => ({ ...m }));
    for (const match of this.matches) {
      if (match.status === "live") {
        match.status = "pending";
        match.scoreA = 0;
        match.scoreB = 0;
      }
    }
    this.bracketSize = snapshot.bracketSize;
    this.rounds = snapshot.rounds;
    this.currentMatchId = null;
    this.championId = snapshot.championId;
    this.active = null;
    this.initialized = true;
  }
  /**
   * After a restore, everyone is offline. In the lobby absent players are dropped
   * after the grace period; while running they forfeit after it unless they return.
   */
  resume(now = this.now()) {
    if (!this.initialized || this.closed || this.phase === "finished") return;
    for (const player of this.players) {
      if (player.withdrawn || !player.connected) this.armDisconnectTimer(player.id, now);
    }
    this.ensureNextMatch(now);
    this.persist();
  }
  persist() {
    this.onPersist?.(this.snapshot());
  }
  /* ------------------------------- helpers ------------------------------- */
  player(id) {
    if (!id) return null;
    return this.players.find((p) => p.id === id) ?? null;
  }
  isWithdrawn(id) {
    const player = this.player(id);
    return !player || player.withdrawn;
  }
  connOfPlayer(playerId) {
    return this.player(playerId)?.connId ?? null;
  }
  sendToPlayer(playerId, message) {
    const connId = this.connOfPlayer(playerId);
    if (connId) this.sink.send(connId, message);
  }
  sendError(connId, code, message) {
    this.sink.send(connId, { type: "terror", code, message });
  }
  getState(now = this.now()) {
    const players = this.players.map((p) => ({
      id: p.id,
      name: p.name,
      connected: p.connected,
      isHost: p.isHost,
      withdrawn: p.withdrawn
    }));
    return {
      code: this.code,
      phase: this.phase,
      hostId: this.hostId,
      players,
      matches: this.matches.map((m) => ({ ...m })),
      bracketSize: this.bracketSize,
      rounds: this.rounds,
      currentMatchId: this.currentMatchId,
      championId: this.championId,
      target: this.target,
      winBy: this.winBy,
      serverTime: now,
      createdAt: this.createdAt
    };
  }
  broadcastState(now = this.now()) {
    const message = { type: "tstate", state: this.getState(now) };
    for (const player of [...this.players]) {
      if (player.connId) this.sink.send(player.connId, message);
    }
  }
  /* --------------------------------- join --------------------------------- */
  /**
   * Binds a transport connection to a player.
   * - a known token reclaims that player's place (after reload or reconnect),
   * - the host token creates the founder's place,
   * - a nickname joins the lobby as a new player while the tournament hasn't started.
   */
  join(connId, token, rawName, now = this.now()) {
    if (this.closed) return { ok: false, code: "T_CLOSED", message: "Turnaj u\u017E byl uzav\u0159en." };
    if (!this.initialized) return { ok: false, code: "T_NOT_FOUND", message: "Turnaj neexistuje." };
    const name = normalizeNickname(rawName ?? "");
    let player = token ? this.players.find((p) => p.token === token) : void 0;
    if (player) {
      if (player.withdrawn) {
        return { ok: false, code: "T_OUT", message: "V tomto turnaji jsi u\u017E skon\u010Dil. Zalo\u017E nov\xFD." };
      }
      if (name && name !== player.name && !this.nameTaken(name, player.id)) player.name = name;
    } else {
      if (!isValidNickname(name)) {
        return { ok: false, code: "T_BAD_NAME", message: "Zadej p\u0159ezd\xEDvku (1\u201314 znak\u016F)." };
      }
      if (this.phase !== "lobby") {
        return { ok: false, code: "T_CLOSED", message: "Turnaj u\u017E za\u010Dal. P\u0159ipojit se d\xE1 jen p\u0159ed jeho spu\u0161t\u011Bn\xEDm." };
      }
      if (this.players.length >= TOURNAMENT_MAX_PLAYERS) {
        return { ok: false, code: "T_FULL", message: "Turnaj je pln\xFD (max 8 hr\xE1\u010D\u016F)." };
      }
      if (this.nameTaken(name)) {
        return { ok: false, code: "T_BAD_NAME", message: `P\u0159ezd\xEDvku \u201E${name}\u201C u\u017E m\xE1 n\u011Bkdo jin\xFD. Zkus jinou.` };
      }
      const isHost = Boolean(this.hostToken && token && token === this.hostToken);
      player = {
        id: `pl${this.nextPlayerSeq++}`,
        name,
        token: isHost ? this.hostToken : makeToken2(),
        isHost,
        withdrawn: false,
        joinedAt: now,
        connected: true,
        connId
      };
      this.players.push(player);
      if (isHost) this.hostId = player.id;
    }
    if (player.connId && player.connId !== connId) {
      const oldConn = player.connId;
      this.connToPlayer.delete(oldConn);
      this.sink.send(oldConn, {
        type: "treplaced",
        message: "Toto za\u0159\xEDzen\xED se p\u0159ipojilo znovu v jin\xE9 kart\u011B."
      });
    }
    player.connId = connId;
    player.connected = true;
    this.connToPlayer.set(connId, player.id);
    this.clearDisconnectTimer(player.id);
    this.sink.send(connId, {
      type: "twelcome",
      you: player.id,
      token: player.token,
      state: this.getState(now),
      serverTime: now
    });
    const active = this.active;
    if (active) {
      for (const side of ["a", "b"]) {
        if (active.sidePlayer[side] === player.id) {
          const sidePlayer = active.room.getState(now).players[sideToRoomPlayer(side)];
          if (!sidePlayer || !sidePlayer.connected) {
            active.room.join(active.sideConn[side], active.sideToken[side], now);
          }
        }
      }
    }
    this.broadcastState(now);
    this.ensureNextMatch(now);
    this.persist();
    return { ok: true, playerId: player.id, token: player.token, state: this.getState(now) };
  }
  nameTaken(name, exceptId) {
    const lower = name.toLowerCase();
    return this.players.some((p) => p.id !== exceptId && p.name.toLowerCase() === lower);
  }
  /* ----------------------------- start + bracket ----------------------------- */
  startTournament(player, now) {
    if (player.id !== this.hostId) {
      this.sendToPlayer(player.id, {
        type: "terror",
        code: "T_NOT_HOST",
        message: "Turnaj m\u016F\u017Ee spustit jen zakladatel."
      });
      return;
    }
    if (this.phase !== "lobby") return;
    if (this.players.length < TOURNAMENT_MIN_PLAYERS) {
      this.sendToPlayer(player.id, {
        type: "terror",
        code: "T_CANT_START",
        message: `Na turnaj pot\u0159ebuje\u0161 aspo\u0148 ${TOURNAMENT_MIN_PLAYERS} hr\xE1\u010De.`
      });
      return;
    }
    const { size, rounds, matches } = createBracket(this.players.map((p) => p.id));
    this.bracketSize = size;
    this.rounds = rounds;
    this.matches = matches;
    this.phase = "running";
    this.championId = null;
    this.currentMatchId = null;
    this.active = null;
    for (const p of this.players) p.withdrawn = false;
    for (const match of [...this.matches]) {
      if (isFirstRoundBye(match)) {
        const winnerId = match.a ?? match.b;
        this.advanceWinner(match, winnerId, null, false, now);
      }
    }
    this.broadcastState(now);
    this.ensureNextMatch(now);
    this.persist();
  }
  /** Records the winner of a finished match and pushes them into the next round. */
  advanceWinner(match, winnerId, loserId, walkover, now) {
    match.winner = winnerId;
    match.loser = loserId;
    match.status = "done";
    match.walkover = walkover;
    if (match.round + 1 >= this.rounds) {
      this.championId = winnerId;
      this.phase = "finished";
      return;
    }
    const nextPos = nextSlotFor(match.round, match.slot);
    const nextMatch = findMatch(this.matches, nextPos.round, nextPos.slot);
    if (!nextMatch) return;
    if (nextPos.side === "a") nextMatch.a = winnerId;
    else nextMatch.b = winnerId;
    nextMatch.scoreA = 0;
    nextMatch.scoreB = 0;
    this.settlePendingMatch(nextMatch, now);
  }
  /** A pending match with both players known is played – unless someone already forfeited. */
  settlePendingMatch(match, now) {
    if (match.status !== "pending" || !match.a || !match.b) return;
    const aOut = this.isWithdrawn(match.a);
    const bOut = this.isWithdrawn(match.b);
    if (!aOut && !bOut) return;
    const winnerId = aOut ? match.b : match.a;
    const loserId = aOut ? match.a : match.b;
    this.advanceWinner(match, winnerId, loserId, true, now);
  }
  /** Starts the next playable match if the court is free. */
  ensureNextMatch(now) {
    if (this.closed || this.phase !== "running" || this.active || this.nextMatchTimer !== null) return;
    let changed = true;
    while (changed) {
      changed = false;
      for (const match of this.matches) {
        if (match.status === "pending" && match.a && match.b) {
          const before = match.status;
          this.settlePendingMatch(match, now);
          if (match.status !== before) changed = true;
        }
      }
    }
    if (this.phase !== "running" || this.active) return;
    const next = this.matches.find((m) => m.status === "pending" && m.a !== null && m.b !== null);
    if (next) {
      this.launchMatch(next, now);
      return;
    }
    const anyLive = this.matches.some((m) => m.status === "live");
    const anyPending = this.matches.some((m) => m.status === "pending");
    if (!anyLive && !anyPending && this.rounds > 0) {
      const finalMatch = findMatch(this.matches, this.rounds - 1, 0);
      if (finalMatch?.winner) {
        this.championId = finalMatch.winner;
        this.phase = "finished";
        this.broadcastState(now);
      }
    }
  }
  clearNextMatchTimer() {
    if (this.nextMatchTimer !== null) {
      this.sink.clearTimer(this.nextMatchTimer);
      this.nextMatchTimer = null;
    }
  }
  /** After a result overlay: either the tournament is finished or the next match starts shortly. */
  scheduleNextMatch(now) {
    this.clearNextMatchTimer();
    if (this.closed || this.phase !== "running" || this.active) return;
    const hasNext = this.matches.some((m) => m.status === "pending" && m.a !== null && m.b !== null);
    const allDone = this.matches.every((m) => m.status === "done");
    if (!hasNext || allDone || this.nextMatchDelayMs <= 0) {
      this.ensureNextMatch(now);
      return;
    }
    this.nextMatchTimer = this.sink.setTimer(() => {
      this.nextMatchTimer = null;
      this.ensureNextMatch(this.now());
      this.persist();
    }, this.nextMatchDelayMs);
  }
  launchMatch(match, now) {
    const a = this.player(match.a);
    const b = this.player(match.b);
    if (!a || !b) return;
    match.status = "live";
    match.scoreA = 0;
    match.scoreB = 0;
    match.winner = null;
    match.loser = null;
    match.walkover = false;
    this.currentMatchId = match.id;
    const sidePlayer = { a: a.id, b: b.id };
    const sideConn = {
      a: `m:${match.id}:${a.id}`,
      b: `m:${match.id}:${b.id}`
    };
    const playerByConn = /* @__PURE__ */ new Map([
      [sideConn.a, a.id],
      [sideConn.b, b.id]
    ]);
    const active = {
      matchId: match.id,
      round: match.round,
      slot: match.slot,
      sidePlayer,
      sideConn,
      playerByConn,
      room: null,
      sideToken: { a: "", b: "" },
      finalized: false
    };
    const room = new RoomCore(this.code, this.makeMatchSink(active), {
      now: this.now,
      rng: this.rng,
      graceMs: this.graceMs,
      pointEndDelayMs: this.pointEndDelayMs,
      target: this.target,
      winBy: this.winBy
    });
    active.room = room;
    this.active = active;
    const { hostToken } = room.init(now);
    const joinedA = room.join(sideConn.a, hostToken, now);
    if (joinedA.ok) active.sideToken.a = joinedA.token;
    const joinedB = room.join(sideConn.b, void 0, now);
    if (joinedB.ok) active.sideToken.b = joinedB.token;
    for (const side of ["a", "b"]) {
      if (active.sideToken[side]) room.handleMessage(sideConn[side], { type: "ready", ready: true }, now);
    }
    for (const side of ["a", "b"]) {
      const player = this.player(sidePlayer[side]);
      if (player && !player.connected) room.disconnect(sideConn[side], this.graceMs, now);
    }
    this.syncActive(now);
    this.broadcastState(now);
  }
  /** Sink for the embedded RoomCore: forwards match frames to the two participants. */
  makeMatchSink(active) {
    const forward = /* @__PURE__ */ __name((connId, message) => {
      const stillRelevant = this.active === active || active.finalized && message.type === "match_over";
      if (!stillRelevant) return;
      const playerId = active.playerByConn.get(connId);
      if (!playerId) return;
      const conn = this.connOfPlayer(playerId);
      if (!conn) return;
      this.sink.send(conn, { type: "tmatch", matchId: active.matchId, round: active.round, event: message });
    }, "forward");
    const stateBearing = /* @__PURE__ */ __name((message) => message.type === "state" || message.type === "point_end" || message.type === "match_over", "stateBearing");
    return {
      sendConn: /* @__PURE__ */ __name((connId, message) => forward(connId, message), "sendConn"),
      sendPlayer: /* @__PURE__ */ __name((side, message) => forward(active.sideConn[roomPlayerToSide(side)], message), "sendPlayer"),
      // Both phones get the frame first; only then the bracket is synced. That way a
      // match_over reaches both players before a possible next match replaces it.
      broadcast: /* @__PURE__ */ __name((message) => {
        forward(active.sideConn.a, message);
        forward(active.sideConn.b, message);
        if (stateBearing(message)) this.syncActive(this.now());
      }, "broadcast"),
      setTimer: /* @__PURE__ */ __name((callback, delayMs) => this.sink.setTimer(callback, delayMs), "setTimer"),
      clearTimer: /* @__PURE__ */ __name((handle) => this.sink.clearTimer(handle), "clearTimer")
    };
  }
  /** Copies the embedded match state into the public bracket and handles its end. */
  syncActive(now) {
    const active = this.active;
    if (!active) return;
    const roomState = active.room.getState(now);
    const match = findMatch(this.matches, active.round, active.slot);
    if (!match) return;
    const scoreA = roomState.scores.p1;
    const scoreB = roomState.scores.p2;
    const bracketChanged = match.scoreA !== scoreA || match.scoreB !== scoreB;
    match.scoreA = scoreA;
    match.scoreB = scoreB;
    if (roomState.phase === "match_over" && roomState.winner && !active.finalized) {
      active.finalized = true;
      const winnerSide = roomPlayerToSide(roomState.winner);
      const winnerId = active.sidePlayer[winnerSide];
      const loserId = active.sidePlayer[otherSide(winnerSide)];
      this.active = null;
      this.currentMatchId = null;
      this.advanceWinner(match, winnerId, loserId, roomState.walkover, now);
      this.broadcastState(now);
      this.scheduleNextMatch(now);
      this.persist();
      return;
    }
    if (bracketChanged) {
      this.broadcastState(now);
      this.persist();
    }
  }
  /* ------------------------------ in-match frames ------------------------------ */
  handleSwing(player, message, now) {
    const active = this.active;
    if (!active) {
      this.sendToPlayer(player.id, {
        type: "terror",
        code: "T_INVALID",
        message: "Moment\xE1ln\u011B neb\u011B\u017E\xED \u017E\xE1dn\xFD z\xE1pas."
      });
      return;
    }
    let side = null;
    if (active.sidePlayer.a === player.id) side = "a";
    else if (active.sidePlayer.b === player.id) side = "b";
    if (!side) return;
    const swing = {
      type: "swing",
      power: message.power,
      angle: message.angle,
      clientTime: message.clientTime,
      ...message.ballId ? { ballId: message.ballId } : {},
      ...message.timingOffsetMs !== void 0 ? { timingOffsetMs: message.timingOffsetMs } : {}
    };
    active.room.handleMessage(active.sideConn[side], swing, now);
    this.syncActive(now);
  }
  /* --------------------------------- leaving --------------------------------- */
  /** Explicit leave (player tapped "Opustit turnaj"). */
  leave(connId, now = this.now()) {
    const playerId = this.connToPlayer.get(connId);
    if (!playerId) return;
    const player = this.player(playerId);
    if (!player) return;
    this.connToPlayer.delete(connId);
    player.connId = null;
    player.connected = false;
    this.clearDisconnectTimer(player.id);
    this.forfeit(player, now);
    this.persist();
  }
  /** Transport closed (tab hidden, network drop, app killed). Starts the 60 s grace. */
  disconnect(connId, graceMs = this.graceMs, now = this.now()) {
    const playerId = this.connToPlayer.get(connId);
    if (!playerId) return;
    this.connToPlayer.delete(connId);
    const player = this.player(playerId);
    if (!player || player.connId !== connId) return;
    player.connected = false;
    player.connId = null;
    this.clearDisconnectTimer(playerId);
    const active = this.active;
    if (active) {
      for (const side of ["a", "b"]) {
        if (active.sidePlayer[side] === playerId) {
          active.room.disconnect(active.sideConn[side], graceMs, now);
          this.syncActive(now);
        }
      }
    }
    this.broadcastState(now);
    if (this.phase === "finished" || this.closed) return;
    if (graceMs <= 0) {
      this.finalizeDisconnect(playerId, now);
      return;
    }
    this.armDisconnectTimer(playerId, now);
    this.persist();
  }
  armDisconnectTimer(playerId, now) {
    if (this.disconnectTimers.has(playerId)) return;
    const delay = this.graceMs;
    void now;
    const handle = this.sink.setTimer(() => {
      this.disconnectTimers.delete(playerId);
      this.finalizeDisconnect(playerId, this.now());
    }, Math.max(0, delay));
    this.disconnectTimers.set(playerId, handle);
  }
  clearDisconnectTimer(playerId) {
    const handle = this.disconnectTimers.get(playerId);
    if (handle !== void 0) {
      this.sink.clearTimer(handle);
      this.disconnectTimers.delete(playerId);
    }
  }
  /** The grace period ran out: the player forfeits the tournament. */
  finalizeDisconnect(playerId, now) {
    if (this.closed) return;
    const player = this.player(playerId);
    if (!player || player.connected || player.withdrawn) return;
    this.forfeit(player, now);
    this.persist();
  }
  forfeit(player, now) {
    if (player.withdrawn) return;
    if (this.phase === "lobby") {
      this.removeFromLobby(player, now);
      return;
    }
    if (this.phase !== "running") return;
    player.withdrawn = true;
    const active = this.active;
    if (active) {
      for (const side of ["a", "b"]) {
        if (active.sidePlayer[side] !== player.id) continue;
        active.room.disconnect(active.sideConn[side], 0, now);
        this.syncActive(now);
      }
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const match of this.matches) {
        if (match.status === "pending" && match.a && match.b) {
          const before = match.status;
          this.settlePendingMatch(match, now);
          if (match.status !== before) changed = true;
        }
      }
    }
    this.broadcastState(now);
    this.ensureNextMatch(now);
  }
  removeFromLobby(player, now) {
    this.players = this.players.filter((p) => p.id !== player.id);
    if (player.isHost || this.hostId === player.id) {
      this.close("Zakladatel turnaj opustil. Zalo\u017E nov\xFD turnaj.");
      return;
    }
    this.broadcastState(now);
  }
  /** Closes the tournament for everyone (host left the lobby). */
  close(message, now = this.now()) {
    if (this.closed) return;
    this.closed = true;
    this.clearNextMatchTimer();
    for (const player of this.players) {
      this.clearDisconnectTimer(player.id);
      if (player.connId) this.sink.send(player.connId, { type: "tclosed", message });
    }
    for (const match of this.matches) match.status = match.status === "live" ? "done" : match.status;
    this.active = null;
    this.currentMatchId = null;
    this.persist();
  }
  /* ------------------------------- dispatching ------------------------------- */
  handleMessage(connId, message, now = this.now()) {
    if (message.type === "tjoin") {
      if (message.code !== this.code) {
        this.sendError(connId, "T_NOT_FOUND", "K\xF3d turnaje nesouhlas\xED.");
        return;
      }
      const result = this.join(connId, message.token, message.name, now);
      if (!result.ok) this.sendError(connId, result.code, result.message);
      return;
    }
    const playerId = this.connToPlayer.get(connId);
    const player = this.player(playerId);
    if (!player) {
      this.sendError(connId, "T_INVALID", "Nejd\u0159\xEDv se p\u0159ipoj do turnaje.");
      return;
    }
    switch (message.type) {
      case "tping":
        this.sink.send(connId, {
          type: "tpong",
          clientTime: message.clientTime,
          seq: message.seq,
          serverTime: now
        });
        break;
      case "tstart":
        this.startTournament(player, now);
        break;
      case "tswing":
        this.handleSwing(player, message, now);
        break;
      case "tleave":
        this.leave(connId, now);
        break;
      default:
        break;
    }
  }
  /** Test helper: human-readable match id lookup. */
  static matchId(round, slot) {
    return matchIdFor(round, slot);
  }
};

// worker/tournament.ts
var MAX_FRAME_BYTES2 = 4096;
var SNAPSHOT_KEY = "snapshot";
function json2(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}
__name(json2, "json");
var TournamentDO = class {
  static {
    __name(this, "TournamentDO");
  }
  ctx;
  core = null;
  connections = /* @__PURE__ */ new Map();
  nextConnId = 1;
  restoreChecked = false;
  constructor(ctx, _env) {
    this.ctx = ctx;
  }
  makeSink() {
    return {
      send: /* @__PURE__ */ __name((connId, message) => this.sendConn(connId, message), "send"),
      setTimer: /* @__PURE__ */ __name((callback, delayMs) => setTimeout(callback, delayMs), "setTimer"),
      clearTimer: /* @__PURE__ */ __name((handle) => clearTimeout(handle), "clearTimer")
    };
  }
  async ensureCore(code) {
    if (!this.core) {
      this.core = new TournamentCore(code, this.makeSink(), {
        now: /* @__PURE__ */ __name(() => Date.now(), "now"),
        onPersist: /* @__PURE__ */ __name((snapshot) => {
          this.ctx.storage.put(SNAPSHOT_KEY, snapshot).catch(() => void 0);
        }, "onPersist")
      });
    }
    if (!this.restoreChecked && !this.core.isInitialized) {
      this.restoreChecked = true;
      const snapshot = await this.ctx.storage.get(SNAPSHOT_KEY);
      if (snapshot) {
        this.core.restore(snapshot);
        this.core.resume();
      }
    }
    return this.core;
  }
  async fetch(request) {
    const url = new URL(request.url);
    const code = normalizeTournamentCode(url.searchParams.get("tournament") ?? url.searchParams.get("code") ?? "");
    if (!isValidTournamentCode(code)) return json2({ error: "INVALID_TOURNAMENT" }, 400);
    if (url.pathname === "/init" && request.method === "POST") {
      return this.handleInit(code);
    }
    if (url.pathname === "/ws") {
      if ((request.headers.get("Upgrade") ?? "").toLowerCase() !== "websocket") {
        return json2({ error: "UPGRADE_REQUIRED" }, 426);
      }
      const core = await this.ensureCore(code);
      if (!core.isInitialized || core.isClosed) return json2({ error: "TOURNAMENT_NOT_FOUND" }, 404);
      return this.handleWebSocket(core);
    }
    if (url.pathname === "/exists" && request.method === "GET") {
      const core = await this.ensureCore(code);
      return json2({ exists: core.isInitialized && !core.isClosed });
    }
    return json2({ error: "NOT_FOUND" }, 404);
  }
  async handleInit(code) {
    const core = await this.ensureCore(code);
    if (core.isInitialized || core.isClosed) return json2({ error: "EXISTS" }, 409);
    const existing = await this.ctx.storage.get(SNAPSHOT_KEY);
    if (existing) return json2({ error: "EXISTS" }, 409);
    const { hostToken } = core.init();
    return json2({ code, hostToken, createdAt: core.getState().createdAt }, 201);
  }
  handleWebSocket(core) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const conn = { id: `t${this.nextConnId++}`, ws: server, playerId: null };
    this.connections.set(conn.id, conn);
    server.addEventListener("message", (event) => this.onMessage(core, conn, event.data));
    server.addEventListener("close", () => this.onClose(conn));
    server.addEventListener("error", () => this.onClose(conn));
    return new Response(null, { status: 101, webSocket: client });
  }
  send(conn, message) {
    if (conn.ws.readyState !== 1) return;
    try {
      conn.ws.send(JSON.stringify(message));
    } catch {
      this.onClose(conn);
    }
  }
  sendConn(connId, message) {
    const conn = this.connections.get(connId);
    if (!conn) return;
    this.send(conn, message);
    if (message.type === "treplaced") {
      conn.playerId = null;
      this.connections.delete(conn.id);
      try {
        conn.ws.close(TOURNAMENT_CLOSE_REPLACED, "session_replaced");
      } catch {
      }
    }
  }
  onClose(conn) {
    if (!this.connections.delete(conn.id)) return;
    conn.playerId = null;
    this.core?.disconnect(conn.id);
  }
  onMessage(core, conn, raw) {
    if (typeof raw !== "string") {
      this.send(conn, { type: "terror", code: "T_BAD_MESSAGE", message: "O\u010Dek\xE1v\xE1m textov\xFD JSON." });
      return;
    }
    if (raw.length === 0 || raw.length > MAX_FRAME_BYTES2) {
      this.send(conn, { type: "terror", code: "T_BAD_MESSAGE", message: "Zpr\xE1va je pr\xE1zdn\xE1 nebo p\u0159\xEDli\u0161 dlouh\xE1." });
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.send(conn, { type: "terror", code: "T_BAD_MESSAGE", message: "Neplatn\xFD JSON." });
      return;
    }
    const validation = parseTournamentClientMessage(parsed);
    if (!validation.ok) {
      this.send(conn, { type: "terror", code: "T_BAD_MESSAGE", message: validation.error });
      return;
    }
    const message = validation.value;
    if (message.type === "tjoin") {
      if (message.code !== core.code) {
        this.send(conn, { type: "terror", code: "T_NOT_FOUND", message: "K\xF3d turnaje nesouhlas\xED." });
        return;
      }
      const result = core.join(conn.id, message.token, message.name);
      if (result.ok) conn.playerId = result.playerId;
      else this.send(conn, { type: "terror", code: result.code, message: result.message });
      return;
    }
    if (!conn.playerId) {
      this.send(conn, { type: "terror", code: "T_INVALID", message: "Nejd\u0159\xEDv se p\u0159ipoj do turnaje." });
      return;
    }
    core.handleMessage(conn.id, message);
  }
};

// worker/index.ts
var JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer"
};
function json3(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}
__name(json3, "json");
function secureRandom() {
  const bucket = new Uint32Array(1);
  crypto.getRandomValues(bucket);
  return bucket[0] / 4294967296;
}
__name(secureRandom, "secureRandom");
function roomStub(env, code) {
  const id = env.ROOMS.idFromName(code);
  return env.ROOMS.get(id);
}
__name(roomStub, "roomStub");
async function createRoom(env) {
  if (!env.ROOMS) {
    return json3(
      {
        error: "REALTIME_UNAVAILABLE",
        message: "Durable Object binding ROOMS nen\xED v tomto prost\u0159ed\xED dostupn\xFD. Hra p\u0159ejde do lok\xE1ln\xEDho re\u017Eimu."
      },
      501
    );
  }
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = makeRoomCode(secureRandom);
    const response = await roomStub(env, code).fetch(`https://room.internal/init?code=${code}`, {
      method: "POST"
    });
    if (response.status === 201) {
      const created = await response.json();
      if (created.hostToken) {
        return json3(
          {
            code,
            hostToken: created.hostToken,
            wsPath: `/ws?room=${code}`
          },
          201
        );
      }
      return json3({ error: "ROOM_CREATE_FAILED", message: "Kurt se nepoda\u0159ilo zalo\u017Eit." }, 502);
    }
    if (response.status !== 409) {
      return json3({ error: "ROOM_CREATE_FAILED", message: "Kurt se nepoda\u0159ilo zalo\u017Eit." }, 502);
    }
  }
  return json3({ error: "ROOM_CREATE_FAILED", message: "Nepoda\u0159ilo se naj\xEDt voln\xFD k\xF3d, zkus to znovu." }, 503);
}
__name(createRoom, "createRoom");
async function roomExists(env, code) {
  if (!env.ROOMS || !isValidRoomCode(code)) return false;
  const response = await roomStub(env, code).fetch(`https://room.internal/exists?code=${code}`);
  if (!response.ok) return false;
  const data = await response.json();
  return data.exists === true;
}
__name(roomExists, "roomExists");
function tournamentStub(env, code) {
  const id = env.TOURNAMENTS.idFromName(code);
  return env.TOURNAMENTS.get(id);
}
__name(tournamentStub, "tournamentStub");
async function createTournament(env) {
  if (!env.TOURNAMENTS) {
    return json3(
      {
        error: "REALTIME_UNAVAILABLE",
        message: "Durable Object binding TOURNAMENTS nen\xED v tomto prost\u0159ed\xED dostupn\xFD. Turnaj p\u0159ejde do lok\xE1ln\xEDho re\u017Eimu."
      },
      501
    );
  }
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = makeRoomCode(secureRandom);
    const response = await tournamentStub(env, code).fetch(`https://tournament.internal/init?code=${code}`, {
      method: "POST"
    });
    if (response.status === 201) {
      const created = await response.json();
      if (created.hostToken) {
        return json3(
          {
            code,
            hostToken: created.hostToken,
            wsPath: `/ws/tournament?code=${code}`
          },
          201
        );
      }
      return json3({ error: "TOURNAMENT_CREATE_FAILED", message: "Turnaj se nepoda\u0159ilo zalo\u017Eit." }, 502);
    }
    if (response.status !== 409) {
      return json3({ error: "TOURNAMENT_CREATE_FAILED", message: "Turnaj se nepoda\u0159ilo zalo\u017Eit." }, 502);
    }
  }
  return json3(
    { error: "TOURNAMENT_CREATE_FAILED", message: "Nepoda\u0159ilo se naj\xEDt voln\xFD k\xF3d, zkus to znovu." },
    503
  );
}
__name(createTournament, "createTournament");
async function tournamentExists(env, code) {
  if (!env.TOURNAMENTS || !isValidTournamentCode(code)) return false;
  const response = await tournamentStub(env, code).fetch(`https://tournament.internal/exists?code=${code}`);
  if (!response.ok) return false;
  const data = await response.json();
  return data.exists === true;
}
__name(tournamentExists, "tournamentExists");
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json3({
        ok: true,
        service: "pulse-rally",
        realtime: Boolean(env.ROOMS),
        tournaments: Boolean(env.TOURNAMENTS),
        time: Date.now()
      });
    }
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      return createRoom(env);
    }
    const existsMatch = /^\/api\/rooms\/([A-Za-z0-9]{4,6})$/.exec(url.pathname);
    if (existsMatch && request.method === "GET") {
      const code = normalizeRoomCode(existsMatch[1]);
      return json3({ code, exists: await roomExists(env, code) });
    }
    if (url.pathname === "/api/tournaments" && request.method === "POST") {
      return createTournament(env);
    }
    const tournamentMatch = /^\/api\/tournaments\/([A-Za-z0-9]{4,6})$/.exec(url.pathname);
    if (tournamentMatch && request.method === "GET") {
      const code = normalizeTournamentCode(tournamentMatch[1]);
      return json3({ code, exists: await tournamentExists(env, code) });
    }
    if (url.pathname === "/ws/tournament") {
      if ((request.headers.get("Upgrade") ?? "").toLowerCase() !== "websocket") {
        return json3({ error: "UPGRADE_REQUIRED" }, 426);
      }
      if (!env.TOURNAMENTS) {
        return json3({ error: "REALTIME_UNAVAILABLE", message: "Realtime relay nen\xED dostupn\xFD." }, 501);
      }
      const code = normalizeTournamentCode(url.searchParams.get("code") ?? url.searchParams.get("tournament") ?? "");
      if (!isValidTournamentCode(code)) return json3({ error: "INVALID_TOURNAMENT" }, 400);
      const internal = new Request(`https://tournament.internal/ws?tournament=${code}`, request);
      return tournamentStub(env, code).fetch(internal);
    }
    if (url.pathname === "/ws") {
      if ((request.headers.get("Upgrade") ?? "").toLowerCase() !== "websocket") {
        return json3({ error: "UPGRADE_REQUIRED" }, 426);
      }
      if (!env.ROOMS) {
        return json3({ error: "REALTIME_UNAVAILABLE", message: "Realtime relay nen\xED dostupn\xFD." }, 501);
      }
      const code = normalizeRoomCode(url.searchParams.get("room") ?? "");
      if (!isValidRoomCode(code)) return json3({ error: "INVALID_ROOM" }, 400);
      const internal = new Request(`https://room.internal/ws?room=${code}`, request);
      return roomStub(env, code).fetch(internal);
    }
    if (url.pathname.startsWith("/api/")) {
      return json3({ error: "NOT_FOUND" }, 404);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return json3({ error: "NOT_FOUND" }, 404);
  }
};
export {
  RoomDO,
  TournamentDO,
  index_default as default
};
//# sourceMappingURL=index.js.map
