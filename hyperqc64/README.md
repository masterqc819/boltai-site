# HyperQc-64 Web — coreclips.xyz/hyperqc64
made in quebec by yan

Online N64 in the browser. Upload this whole `hyperqc64/` folder to the
coreclips site root (same publish route as other coreclips surfaces).
Screenshot approval BEFORE upload (Yannick rule).

## What works
- **Account create/login**: real Hyper-Core account (same server as Real
  HyperCity, `real-hypercity-server.yannicklaflamme25.workers.dev`
  `/api/register` `/api/login` `/api/me` `/api/logout`). CORS already allows
  coreclips.xyz + hyper-core.net + localhost. Session token in localStorage.
  **Username = in-game/netplay name automatically** (preset into the
  emulator netplay name, shown as player tag; no retyping popup).
- **WASM N64 core**: EmulatorJS stable CDN (GPL-3.0) running
  mupen64plus_next (GPL) compiled to WebAssembly. Core files load from
  cdn.emulatorjs.org at runtime; nothing to self-host. Self-hosting the
  data folder later = drop it in and change EJS_pathtodata.
- **Own ROM upload, local only**: .z64/.v64/.n64 picked/dropped, parsed
  (header title), SHA-256 hashed in-browser, played from a blob URL.
  ROM is never uploaded or transferred. Invite links carry the first
  16 hash chars so friends can verify they loaded the same ROM.
- **Free test ROM**: `test-rom/m64p_test_rom.v64` (GPL-2.0/CC-BY-SA-3.0,
  see test-rom/LICENSES-test-rom.txt). No copyrighted ROMs included/linked.
- **Online lobby/netplay**: room code + invite link (?room=CODE&game=HASH),
  EmulatorJS WebRTC netplay (host runs game, inputs streamed, up to
  4 players), signaling via netplay.emulatorjs.org, Google STUN +
  OpenRelay TURN relay fallback for strict NAT. EJS_gameID derived from
  ROM hash so only same-ROM players share a room pool.
  Host: emulator menu → Netplay → Create room named the code.
  Friends: invite link → same ROM → Start → Netplay → Join that room.

## Honest limits
- Netplay room create/join happens in the emulator's own Netplay menu
  (EmulatorJS has no public API to auto-create a named room); our lobby
  code/invite is the coordination layer on top.
- Netplay quality = host upload + WebRTC; TURN relay is a free public
  relay (quota possible). Own signaling/relay later: EmulatorJS-Netplay
  server on Corey hosting + coturn, then change EJS_netplayServer.
- Account is shared with Real HyperCity (one Hyper-Core account) — by
  design, username unique across both.

## Files
- index.html — whole app (account, ROM loader, lobby, emulator config)
- assets/logo.png, assets/icon.png — Yannick's HyperQc-64 logo/icon
- test-rom/ — legal test ROM + licences

## Update: account + leaderboard + self-hosted core
- Core now SELF-HOSTED in `data/` (EmulatorJS stable loader/emulator +
  mupen64plus_next wasm/thread/legacy cores, ~5.8 MB total folder,
  GPL licence in data/LICENSE-emulatorjs.txt). No CDN dependency.
  Verified locally: test ROM renders (screenshot), canvas live.
- Account panel (step 1) + username = netplay name automatically.
- Leaderboard panel (step 4):
  - Auto memory profiles (NTSC offsets, sanity-checked):
    Mario Party coins/stars P1-P4 (0x800F32B8 stride 0x30),
    Mario Party 3 (0x800D1112 stride 0x38),
    Super Mario 64 stars (0x8033B21A).
    Score read from save-state RDRAM snapshot every 20 s (core build
    doesn't export retro_get_memory_data), auto-submits best under
    username when logged in. Anchor-scan unverified on a real game ROM
    yet — if unreadable, UI says so and manual entry is the fallback.
  - Unsupported games: manual / host-verified score, labelled manual.
  - Shared board API: `../server/hyperqc64-leaderboard.js` ready to merge
    into Hyper-Core server (logic tested), NOT deployed yet. Until then
    boards are device-local and labelled as such in the UI.

## Game library (admin installs, users select)
- Step 3 panel: players select from the list; only accounts with server-side
  role `admin` see/use Install. Licence required: homebrew / freeware /
  admin-own + distribution-rights confirmation. No copyrighted ROMs.
- Server module: `../server/hyperqc64-roms.js` (9/9 logic tests), endpoints
  GET/POST/DELETE `/api/hyperqc64/roms`, download logged-in. Not deployed
  until Yannick approves upload + server merge; built-in GPL test ROM is
  selectable meanwhile.
- UI pass 2026-12-30: frontend_design + game_ui_ux skills — obsidian/cyan/
  violet, sticky header + stage, cartridge library cards, focus-visible,
  44px+ targets, reduced-motion, S25 responsive.

## Party netplay model (2026-12-30)
Golf (board turns, host-led) <-> Minigame (rollback-style) phase split,
inspired by Mario Party Ultimate's model — original implementation, no
code/assets/ROMs from that GPL-3.0 native recomp (see
../PARTY-MODE-AUDIT-2026-12-30.md). Host flips phase via
POST /lobbies/:code/ready {phase}; lobby carries phase+turns, players
carry character slot; presence carries mode+slot. Server tests updated.

## HyperGFX + HyperOnline (2026-12-31, local build — NOT uploaded)
Screenshot approval BEFORE upload (Yannick rule). Pack zip in your_files.

### HyperGFX panel (EN/FR, glass UI, next to Load ROM)
Presets Performance 640x480 / Balanced 1280x960 / Ultra-4K 3840x2880 /
Custom; internal resolution, aspect 4:3/16:9/stretch, texture filtering
(bilinear / nearest-3point / enhanced HQ2X), hi-res textures flag,
framebuffer effects, Expansion Pak, RSP Auto/HLE/LLE, overclock
(CountPerOp, netplay-desync warning), manifest auto-apply toggle,
per-game profile save/reset. Persisted in localStorage (global + per-game
by ROM hash; manifest/per-game applies do not pollute the global profile).
Manifest: shared spec — `hyperqc.json`/`*.hyperqc.json` inside the ROM
.zip, sidecar picker / drag-drop, or built-in profile (HyperQc Party 64).
Big-ROM loader: header magic check, 64 MiB cartridge ceiling, clear errors.
Netplay must-match pin (RSP/overclock/Expansion Pak/ROM sha) shown in the
panel, sent with lobby creation, carried in invite links (`&gfx=rsp.oc.exp`)
with one-tap apply-host-pin warning; overclock join warning in lobby flow.
Options reach the core via `EJS_defaultOptions` (loader config.defaultOptions
-> core settings file) AND seeded EJS per-game settings storage (stored
settings otherwise override defaults), then re-applied live via
`gameManager.setVariable`. Proof panel shows state + core options +
core-confirmed intersection read back from `getCoreOptions()`.
Verified against the bundled core (2026-12-31, headless Chrome):
rdp-plugin exposes ONLY gliden64, rsp-plugin ONLY hle (no LLE, no
parallel/angrylion, no rspmode, no stretch value -> "16:9 adjusted",
no parallel-rdp-upscaling). LLE homebrew (Party 64) therefore warns and
does not boot on web (WASM crash observed) — PC bundle LLE plugins are
the route. Hi-res toggle sets the core flag only; texture packs cannot
be injected in the web build yet.

### HyperOnline panel (EN/FR, next to HyperGFX)
In-game worldwide rooms per protocol v1
(~/workspace/hyperqc64-hyperonline/docs/HYPERONLINE-PROTOCOL.md).
Auto-connect toggle (default on): ROM load with manifest `"online": true`
registers with the directory (endpoint configurable, default Hyper-Core
API `/api/hyperonline` — NOT deployed yet, panel says so honestly),
presence + rooms-open count shown before the in-game menu. Player name =
Hyper-Core account, region, public/private+code, input delay auto/manual,
connection status pill, host/join/ready/start/leave, rooms list.
Transport: WebRTC data-channel LOCKSTEP (adaptive delay
clamp(ceil(rtt/2/16.67)+1,1,8), host settings+rng_seed, mismatch join
blocked, disconnect -> CPU mask), directory-WS relay fallback. No
rollback claims. Mailbox bridge: scans `Module.HEAPU8` (verified exposed;
`_retro_get_memory_data` is not) for HONLINE1 (plain/word-reversed/
16-bit-swapped), executes host/list/join/leave/ready/start commands,
writes status/rooms/lobby/presence/ping/seed/inputs back into RDRAM.
Verified locally vs a protocol mock directory (two browser pages:
auto-connect, presence, host/join/ready/start, identical rng_seed,
lockstep input delivery via relay, rom_mismatch blocked, CPU mask;
mailbox cmd=list/host against a struct in real core RDRAM). WebRTC data
channel itself could not open in the headless VM (ICE stays "new" even
for loopback) — needs live-device test once the directory is deployed.

## Webfix 2026-12-31: Party playable on web (PSXForge LLE core)
The bundled mupen64plus_next core is now the PSXForge libdragon LLE
build (unmodified, md5 2b2b53fee043fb802e0042db44b575c9, 1,530,988 B;
core GPLv2 / bundled RetroArch GPLv3 — see data/cores/NOTICE-psxforge.txt
+ README-psxforge.txt, source tarball linked in the page footer).
All four EJS core-variant filenames (-wasm / -legacy-wasm /
-thread-wasm / -thread-legacy-wasm) hold that same file, and the page
pins retroarch_core=mupen64plus_next, ejs_threads=disabled,
webgl2Enabled=enabled (EJS_threads=false) before every start, so EJS
can never pick an HLE/parallel/CDN-fallback core. reports
buildStart bumped to bust the IndexedDB core cache.
Party 64 (built-in, or own ROM matching hash/title) is forced to
rsp-plugin=cxd4 + rdp-plugin=angrylion (GLideN64+cxd4 asserts in
libdragon rdpq_init), EnableLegacyBlending=False, 320x240 (native
framebuffer, same picture as 640x480, ~44% faster headless), aspect
4:3, audio_sync=false. HyperGFX RSP "LLE" now really selects
cxd4+angrylion for any ROM; Auto/HLE keep hle+gliden64 for speed.
Verified headless: Party title -> character select -> board, test ROM
still renders. HyperOnline mailbox: the HONLINE1 struct IS in the heap
under the new core (word-reversed, version + PLAYER 1/HYPERQC ROOM at
ROM offsets 68/904).

## v1.2 Track A (2026-12-31): HyperOnline mailbox fixed (BE1024)
The ROM layout is canonical: 1024-byte big-endian struct
(sdk/hyperonline.h in the Party repo, docs/HYPERONLINE.md there). The
web bridge's old 544-byte little-endian layout is dead; the bridge now
speaks BE1024 through `hyperonline-mailbox.js` (single codec, golden-
vector tests in `../tests/mailbox.test.mjs`), with a chunked heap scan
(the ~1 GB core heap must never be full-scanned per poll — it starves
the game and the directory heartbeat). cmd is cleared to 0 as the ack,
ready is a toggle, status=5 (starting) is held >= 3 s, guest start
syncs from directory heartbeat even if WS signaling lags, and
disconnect clears lobby[i].connected + reserved masks (ROM CPU-fills).
Directory is LIVE at /api/hyperonline. Android HyperOnline.java got
the same BE1024 rewrite. Two-client headless proof:
`../tests/proof-two-clients.cjs`, shots in `../shots-online/`.
Also fixed: HyperGFX settings seeding no longer writes an empty
controlSettings object (EJS loadSettings replaced its default
keyboard/gamepad controls with it, silently killing keyboard input
for first-time players; poisoned storage is repaired on start).
