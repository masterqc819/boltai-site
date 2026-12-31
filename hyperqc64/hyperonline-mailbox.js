/* HyperOnline HONLINE1 mailbox codec — canonical ROM layout (BE1024).
 *
 * Source of truth: hyperqc-party-64 sdk/hyperonline.h + docs/HYPERONLINE.md.
 * The ROM keeps one volatile 1024-byte struct in RDRAM; every u32 is
 * big-endian (native N64), strings are NUL-terminated fixed-size fields.
 * This module is the ONLY place the web bridge encodes/decodes it, and the
 * unit tests (hyperqc64-v12/tests/) import this exact file.
 *
 * Heap image transforms: emulator cores store RDRAM in host memory raw,
 * 32-bit-word-reversed (little-endian host uint32 dram, mupen64plus), or
 * 16-bit-swapped. `phys(logical, transform)` maps a logical mailbox byte
 * offset to its offset inside the heap image. All field access goes
 * through logical offsets, so endianness is handled exactly once: u32
 * fields are big-endian in logical space.
 *
 * The old 544-byte little-endian layout is DEAD. It never matched any
 * shipped ROM; do not reintroduce it.
 */
(function (global) {
  "use strict";

  var SIZE = 1024;
  var MAGIC = "HONLINE1";
  var VERSION = 1;
  var MAX_ROOMS = 8;
  var MAX_PLAYERS = 4;

  var CMD = { NONE: 0, HOST: 1, LIST: 2, JOIN: 3, LEAVE: 4, READY: 5, START: 6 };
  var ST = { IDLE: 0, CONNECTING: 1, HOSTING: 2, LISTED: 3, LOBBY: 4,
             STARTING: 5, INGAME: 6, ERROR: 255 };
  var ERR = { NONE: 0, UNREACHABLE: 1, ROM_MISMATCH: 2, SETTINGS_MISMATCH: 3,
              ROOM_FULL: 4, ROOM_NOT_FOUND: 5, BAD_CODE: 6, NAME_REJECTED: 7,
              VERSION_MISMATCH: 8, NOT_HOST: 9, NOT_READY: 10,
              TRANSPORT_FAILED: 11, RATE_LIMITED: 12, CODE_REQUIRED: 13 };

  /* Exact logical offsets (sdk/hyperonline.h). */
  var OFF = {
    magic: 0,            /* char[8] "HONLINE1" (no NUL) */
    version: 8,          /* u32 BE = 1 */
    cmd: 12,             /* u32 BE ROM -> addon, addon clears to 0 */
    status: 16,          /* u32 BE addon -> ROM */
    errorCode: 20,       /* u32 BE addon -> ROM */
    playerSlot: 24,      /* u32 BE addon -> ROM, 0..3 */
    rngSeed: 28,         /* u32 BE addon/host -> ROM, before status=5 */
    settings: 32,        /* 5 x u32 BE: board, turns, difficulty, language, hash */
    roomId: 52,          /* char[16] both */
    playerName: 68,      /* char[16] ROM -> addon */
    roomCount: 84,       /* u32 BE addon -> ROM, <= 8 */
    rooms: 88,           /* 8 x 88 B */
    lobby: 792,          /* 4 x 28 B */
    roomName: 904,       /* char[24] ROM -> addon (desired); addon -> guest */
    hostFlag: 928,       /* u32 BE both */
    reserved: 932        /* 23 x u32 BE, append-only extensions below */
  };
  var ROOM_SIZE = 88;    /* room_id[16] room_name[24] host_name[16]
                            players max_players board turns ping_ms (u32 BE)
                            region[8] language (u32 BE) */
  var SLOT_SIZE = 28;    /* name[16] character ready connected (u32 BE) */

  /* reserved[] extensions (append-only, all u32 BE unless noted).
   * ROM v1.1.0 zeroes them at boot and never reads them; newer ROMs may. */
  var RES = {
    addonCaps: 932,      /* addon -> ROM: 1 = BE1024 bridge attached */
    disconnectMask: 936, /* addon -> ROM: bit i = slot i disconnected */
    cpuMask: 940,        /* addon -> ROM: bit i = slot i is CPU-filled */
    inputDelay: 944,     /* addon -> ROM: lockstep input delay, frames */
    presence: 948,       /* addon -> ROM: players online in this game */
    pingMs: 952,         /* addon -> ROM: own peer ping, 0 = unknown */
    privateCode: 956,    /* char[8] both: private room code */
    seq: 964,            /* addon -> ROM: increments per write-back */
    remoteInputs: 968,   /* 4 x {u32 input, u32 frame} addon -> ROM */
    localInput: 1000,    /* u32 ROM -> addon: local input bits */
    localFrame: 1004,    /* u32 ROM -> addon: local frame counter */
    flags: 1008,         /* bit0 ROM: want private; bit1 addon: room private;
                            bit2 addon: started; bit3 ROM: auto-connect */
    regionId: 1012,      /* addon -> ROM: directory region index */
    spare: 1016          /* 1016..1024 untouched */
  };
  var FLAG_WANT_PRIVATE = 1, FLAG_ROOM_PRIVATE = 2, FLAG_STARTED = 4,
      FLAG_AUTO_CONNECT = 8;

  var TRANSFORMS = ["plain", "word-reversed", "16bit-swapped"];
  function phys(logical, transform) {
    if (transform === "word-reversed") return (logical & ~3) + (3 - (logical & 3));
    if (transform === "16bit-swapped") return logical ^ 1;
    return logical;
  }
  function magicPattern(transform) {
    var out = new Uint8Array(8);
    for (var i = 0; i < 8; i++) out[phys(i, transform)] = MAGIC.charCodeAt(i);
    return out;
  }

  /* ROM settings hash: FNV-1a over the 4 fields, low byte first per field
   * (main.c hon_settings_hash). Not the directory's JSON hash. */
  function settingsHash(board, turns, difficulty, language) {
    var h = 2166136261 >>> 0;
    var v = [board >>> 0, turns >>> 0, difficulty >>> 0, language >>> 0];
    for (var i = 0; i < 4; i++)
      for (var k = 0; k < 4; k++) {
        h ^= (v[i] >>> (k * 8)) & 0xFF;
        h = Math.imul(h, 16777619) >>> 0;
      }
    return h >>> 0;
  }

  var REGION_SHORT = { "auto": "", "na-east": "NA-E", "na-west": "NA-W",
    "eu-west": "EU-W", "eu-east": "EU-E", "sa": "SA", "asia": "ASIA",
    "oceania": "OCE", "africa": "AFR" };
  function regionShort(region) {
    if (region == null) return "";
    var s = String(region);
    if (Object.prototype.hasOwnProperty.call(REGION_SHORT, s)) return REGION_SHORT[s];
    return s.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 7);
  }
  /* Directory rooms have no room_name; the ROM list screen prints one. */
  function roomDisplayName(room) {
    if (!room) return "";
    if (room.room_name) return String(room.room_name).slice(0, 23);
    if (room.host_name) return (String(room.host_name).toUpperCase() + " ROOM").slice(0, 23);
    return String(room.room_id || "").slice(0, 23);
  }

  function MailboxView(heap, base, transform) {
    this.heap = heap; this.base = base; this.transform = transform || "plain";
  }
  MailboxView.prototype.rd8 = function (off) {
    return this.heap[this.base + phys(off, this.transform)] & 0xFF;
  };
  MailboxView.prototype.wr8 = function (off, v) {
    this.heap[this.base + phys(off, this.transform)] = v & 0xFF;
  };
  MailboxView.prototype.rd32 = function (off) { /* big-endian */
    return ((this.rd8(off) << 24) | (this.rd8(off + 1) << 16) |
            (this.rd8(off + 2) << 8) | this.rd8(off + 3)) >>> 0;
  };
  MailboxView.prototype.wr32 = function (off, v) { /* big-endian */
    v = v >>> 0;
    this.wr8(off, v >>> 24); this.wr8(off + 1, v >>> 16);
    this.wr8(off + 2, v >>> 8); this.wr8(off + 3, v);
  };
  MailboxView.prototype.rdStr = function (off, len) {
    var s = "";
    for (var i = 0; i < len; i++) {
      var c = this.rd8(off + i);
      if (!c) break;
      s += String.fromCharCode(c);
    }
    return s;
  };
  MailboxView.prototype.wrStr = function (off, len, str) {
    var s = String(str == null ? "" : str).slice(0, len - 1);
    for (var i = 0; i < len; i++)
      this.wr8(off + i, i < s.length ? s.charCodeAt(i) & 0x7F : 0);
  };
  MailboxView.prototype.isValid = function () {
    if (this.rdStr(OFF.magic, 8) !== MAGIC) return false;
    if (this.rd32(OFF.version) !== VERSION) return false;
    var cmd = this.rd32(OFF.cmd), status = this.rd32(OFF.status);
    if (cmd > CMD.START) return false;
    if (!(status <= ST.INGAME || status === ST.ERROR)) return false;
    if (this.rd32(OFF.roomCount) > MAX_ROOMS) return false;
    return true;
  };
  /* ROM -> addon snapshot. */
  MailboxView.prototype.readRom = function () {
    return {
      cmd: this.rd32(OFF.cmd),
      status: this.rd32(OFF.status),
      settings: {
        board: this.rd32(OFF.settings), turns: this.rd32(OFF.settings + 4),
        difficulty: this.rd32(OFF.settings + 8),
        language: this.rd32(OFF.settings + 12),
        settings_hash: this.rd32(OFF.settings + 16)
      },
      roomId: this.rdStr(OFF.roomId, 16),
      playerName: this.rdStr(OFF.playerName, 16),
      roomName: this.rdStr(OFF.roomName, 24),
      hostFlag: this.rd32(OFF.hostFlag),
      rngSeed: this.rd32(OFF.rngSeed),
      flags: this.rd32(RES.flags),
      privateCode: this.rdStr(RES.privateCode, 8),
      localInput: this.rd32(RES.localInput),
      localFrame: this.rd32(RES.localFrame)
    };
  };
  MailboxView.prototype.clearCmd = function () { this.wr32(OFF.cmd, CMD.NONE); };

  /* addon -> ROM write-back. Only fields present in `s` are written, so
   * ROM-owned fields (player_name, host's room_name/settings, cmd) are
   * never clobbered by a partial update. `rooms`/`lobby`, when present,
   * are written in full (unused entries zeroed). */
  MailboxView.prototype.writeState = function (s) {
    if (s.status != null) this.wr32(OFF.status, s.status);
    if (s.errorCode != null) this.wr32(OFF.errorCode, s.errorCode);
    if (s.playerSlot != null) this.wr32(OFF.playerSlot, s.playerSlot);
    if (s.rngSeed != null) this.wr32(OFF.rngSeed, s.rngSeed);
    if (s.settings) {
      var st = s.settings;
      this.wr32(OFF.settings, st.board || 0);
      this.wr32(OFF.settings + 4, st.turns || 0);
      this.wr32(OFF.settings + 8, st.difficulty || 0);
      this.wr32(OFF.settings + 12, st.language || 0);
      this.wr32(OFF.settings + 16, settingsHash(st.board || 0, st.turns || 0,
                                                st.difficulty || 0, st.language || 0));
    }
    if (s.roomId != null) this.wrStr(OFF.roomId, 16, s.roomId);
    if (s.roomName != null) this.wrStr(OFF.roomName, 24, s.roomName);
    if (s.hostFlag != null) this.wr32(OFF.hostFlag, s.hostFlag ? 1 : 0);
    if (s.rooms) {
      var rooms = s.rooms.slice(0, MAX_ROOMS);
      this.wr32(OFF.roomCount, rooms.length);
      for (var i = 0; i < MAX_ROOMS; i++) {
        var o = OFF.rooms + i * ROOM_SIZE, r = rooms[i];
        if (!r) { for (var z = 0; z < ROOM_SIZE; z++) this.wr8(o + z, 0); continue; }
        var rs = r.settings || {};
        this.wrStr(o, 16, r.room_id || "");
        this.wrStr(o + 16, 24, roomDisplayName(r));
        this.wrStr(o + 40, 16, r.host_name || "");
        this.wr32(o + 56, Array.isArray(r.players) ? r.players.length : (r.players || 0));
        this.wr32(o + 60, r.max_players || 4);
        this.wr32(o + 64, rs.board != null ? rs.board : (r.board || 0));
        this.wr32(o + 68, rs.turns != null ? rs.turns : (r.turns || 0));
        this.wr32(o + 72, r.ping_ms || 0);
        this.wrStr(o + 76, 8, regionShort(r.region));
        this.wr32(o + 84, rs.language != null ? rs.language : (r.language || 0));
      }
    }
    if (s.lobby) {
      for (var j = 0; j < MAX_PLAYERS; j++) {
        var p = OFF.lobby + j * SLOT_SIZE, slot = s.lobby[j];
        if (!slot) { for (var q = 0; q < SLOT_SIZE; q++) this.wr8(p + q, 0); continue; }
        this.wrStr(p, 16, slot.name || "");
        this.wr32(p + 16, slot.character || 0);
        this.wr32(p + 20, slot.ready ? 1 : 0);
        this.wr32(p + 24, slot.connected ? 1 : 0);
      }
    }
    /* reserved extensions */
    this.wr32(RES.addonCaps, 1);
    if (s.disconnectMask != null) this.wr32(RES.disconnectMask, s.disconnectMask);
    if (s.cpuMask != null) this.wr32(RES.cpuMask, s.cpuMask);
    if (s.inputDelay != null) this.wr32(RES.inputDelay, s.inputDelay);
    if (s.presence != null) this.wr32(RES.presence, s.presence);
    if (s.pingMs != null) this.wr32(RES.pingMs, s.pingMs);
    if (s.privateCode != null) this.wrStr(RES.privateCode, 8, s.privateCode);
    if (s.regionId != null) this.wr32(RES.regionId, s.regionId);
    if (s.flagsAddon != null) {
      var romBits = this.rd32(RES.flags) & (FLAG_WANT_PRIVATE | FLAG_AUTO_CONNECT);
      this.wr32(RES.flags, romBits | (s.flagsAddon &
        (FLAG_ROOM_PRIVATE | FLAG_STARTED)));
    }
    if (s.seq != null) this.wr32(RES.seq, s.seq);
  };
  MailboxView.prototype.writeRemoteInput = function (slot, frame, input) {
    if (slot < 0 || slot >= MAX_PLAYERS) return;
    var o = RES.remoteInputs + slot * 8;
    this.wr32(o, input); this.wr32(o + 4, frame);
  };
  /* Full logical image (tests / proof dumps). */
  MailboxView.prototype.logicalBytes = function () {
    var out = new Uint8Array(SIZE);
    for (var i = 0; i < SIZE; i++) out[i] = this.rd8(i);
    return out;
  };

  /* Scan a heap image for a valid mailbox. Returns {base, transform} or
   * null. Candidates must pass isValid() (magic + BE version 1 + sane
   * cmd/status/room_count), which the old LE544 image cannot fake and a
   * stray "HONLINE1" string in ROM data will not pass. */
  function scanMailbox(heap) {
    if (!heap || heap.length < SIZE) return null;
    for (var t = 0; t < TRANSFORMS.length; t++) {
      var transform = TRANSFORMS[t], pat = magicPattern(transform), pos = 0;
      while (pos <= heap.length - SIZE) {
        var i = heap.indexOf(pat[0], pos);
        if (i < 0 || i > heap.length - SIZE) break;
        var ok = true;
        for (var j = 1; j < 8; j++) if (heap[i + j] !== pat[j]) { ok = false; break; }
        if (ok && new MailboxView(heap, i, transform).isValid())
          return { base: i, transform: transform };
        pos = i + 1;
      }
    }
    return null;
  }

  /* Incremental scanner for big emulator heaps (the web core heap is
   * ~1 GB; a naive full scan every poll starves the game and the
   * directory heartbeat). Pass 1 walks u32-aligned offsets comparing
   * the magic's first word under all three transforms — RDRAM is
   * malloc-aligned and the mailbox struct is 64-byte aligned, so the
   * base is u32-aligned in practice. Pass 2 (only if pass 1 finishes
   * empty) is the byte-wise scanMailbox fallback for odd alignments.
   * Call next(budgetBytes) per tick; returns {base, transform} when
   * found, null while searching, and sets .done when exhausted. */
  var MAGIC_WORD0 = { /* first 4 magic bytes as a little-endian u32 */
    "plain": 0x4C4E4F48,        /* H O N L */
    "word-reversed": 0x484F4E4C,/* L N O H */
    "16bit-swapped": 0x4E4C484F /* O H L N */
  };
  function createScanner(heap) {
    var words = null;
    try {
      if (heap && heap.buffer && heap.byteOffset % 4 === 0)
        words = new Uint32Array(heap.buffer, heap.byteOffset,
                                Math.floor(heap.length / 4));
    } catch (e) { words = null; }
    var idx = 0, pass = words ? 1 : 2;
    var scanner = { done: false, heap: heap,
      next: function (budgetBytes) {
        if (scanner.done || !heap || heap.length < SIZE) {
          scanner.done = true; return null;
        }
        if (pass === 2) {
          scanner.done = true;
          return scanMailbox(heap);
        }
        var budgetWords = Math.max(1024, Math.floor((budgetBytes || 16777216) / 4));
        var end = Math.min(words.length - SIZE / 4, idx + budgetWords);
        for (; idx < end; idx++) {
          var w = words[idx];
          var transform = w === MAGIC_WORD0["word-reversed"] ? "word-reversed"
            : w === MAGIC_WORD0.plain ? "plain"
            : w === MAGIC_WORD0["16bit-swapped"] ? "16bit-swapped" : null;
          if (!transform) continue;
          var base = idx * 4;
          if (new MailboxView(heap, base, transform).isValid()) {
            scanner.done = true;
            return { base: base, transform: transform };
          }
        }
        if (idx >= words.length - SIZE / 4) pass = 2;
        return null;
      } };
    return scanner;
  }

  var api = { SIZE: SIZE, MAGIC: MAGIC, VERSION: VERSION,
    MAX_ROOMS: MAX_ROOMS, MAX_PLAYERS: MAX_PLAYERS,
    CMD: CMD, ST: ST, ERR: ERR, OFF: OFF, RES: RES,
    ROOM_SIZE: ROOM_SIZE, SLOT_SIZE: SLOT_SIZE,
    FLAG_WANT_PRIVATE: FLAG_WANT_PRIVATE, FLAG_ROOM_PRIVATE: FLAG_ROOM_PRIVATE,
    FLAG_STARTED: FLAG_STARTED, FLAG_AUTO_CONNECT: FLAG_AUTO_CONNECT,
    TRANSFORMS: TRANSFORMS, phys: phys, magicPattern: magicPattern,
    settingsHash: settingsHash, regionShort: regionShort,
    roomDisplayName: roomDisplayName, MailboxView: MailboxView,
    scanMailbox: scanMailbox, createScanner: createScanner };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.HyperOnlineMailbox = api;
})(typeof window !== "undefined" ? window : globalThis);
