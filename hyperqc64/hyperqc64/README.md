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
