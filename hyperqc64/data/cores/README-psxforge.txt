Mupen64Plus-Next web core used by PSXForge - complete corresponding source
=========================================================================

psxforge.com plays Nintendo 64 games in the browser with a modified build of the
Mupen64Plus-Next libretro core, linked into the EmulatorJS fork of RetroArch and
compiled to WebAssembly with Emscripten. Both programs are free software:

  Mupen64Plus-Next (mupen64plus-libretro-nx)  GNU General Public License v2
  RetroArch (EmulatorJS fork)                 GNU General Public License v3

This folder holds the complete source of the two core files we serve, our changes
and the scripts that built them.

The files we serve
------------------
  /assets/emu/n64/mupen64plus_next-wasm.data          md5 2b2b53fee043fb802e0042db44b575c9
      single-thread core, built 2026-10-01
  /assets/emu/n64/mupen64plus_next-thread-wasm.data   md5 402c71569474bdf4def7eb673b302028
      threaded core (Angrylion worker threads + audio catch-up), built 2026-10-02

Both are EmulatorJS core packages (7z) with mupen64plus_next_libretro.js / .wasm,
core.json, build.json and license.txt (the GPLv2 text).

What is in mupen64plus-next-psxforge-source.tar.xz
---------------------------------------------------
  mupen64plus-libretro-nx/   the core source exactly as compiled into BOTH served files
                             (upstream EmulatorJS/mupen64plus-libretro-nx, commit
                             4a3925d2861f17719586dffb178c1dd5339d3a68, plus our changes)
  RetroArch/                 the RetroArch source as compiled into the single-thread file
                             (upstream EmulatorJS/RetroArch, commit
                             1eb5edf2b3becf0a7b29520a34545628db0c5416, unchanged)
  patches/psxforge-mupen64plus-next-core.patch
                             our changes to the core, as a diff against the upstream commit
                             (exported with git archive; apply with: patch -p1 --binary)
  patches/psxforge_retroarch_threads_n64aud.patch
                             our changes to RetroArch for the threaded file only
                             (apply to RetroArch/ with: patch -p1 --binary)
  build/                     the scripts that built and packed the two files, unchanged
                             (they contain the folder names of the machine that built them)
  build/ejscore/mupen/       core.json and build.json packed into the core files
  README.txt                 this file

The source trees are byte-exact copies of the trees that were compiled (Windows line
endings as checked out). Object files, backups and the .git folders are left out.

What we changed in the core
---------------------------
  - VR4300 CPU: LLD / SCD instructions, COP0 no-op functions, 64-bit address handling and
    interrupt / exception timing fixes needed by games made with libdragon
  - RCP: 24-bit address masks for AI / DP registers, MI repeat mode, RDRAM init
    sequence of the libdragon IPL3, LLE RSP (cxd4) time slicing and DP interrupt delivery
  - RSP (cxd4): 8 MB RDRAM DMA wrap fix, vector load/store through paraLLEl-RSP code
    (new file mupen64plus-rsp-cxd4/px_bridge.cpp, Makefile / Makefile.common entries)
  - Angrylion RDP: no worker threads when built without pthreads (the single-thread file)
  - Makefile: Emscripten / EmulatorJS build settings (threaded and non-threaded)
  - optional debug tracing (PSXF_TRACE, off in the served files)

How the files were built
------------------------
Toolchain: Emscripten 3.1.74 (emsdk), GNU make for Windows, run from Git Bash on Windows.

Single-thread file (mupen64plus_next-wasm.data):
  1. build/env.sh                 environment (emsdk paths)
  2. build/build_core.sh          core:  emmake make -f Makefile platform=emscripten LLE=1
                                         HAVE_THR_AL=1 GIT_VERSION=" psxforge"
                                         then emar of all objects -> mupen64plus_next_libretro_emscripten.bc
  3. build/build_ra.sh            RetroArch objects (Makefile.emulatorjs, HAVE_THREADS=0, WebGL2)
  4. build/link_ra.sh             final emcc link -> mupen64plus_next_libretro.js / .wasm
  5. build/pack_core.sh           7z package with core.json, build.json, license.txt

Threaded file (mupen64plus_next-thread-wasm.data), in a separate copy of the same trees:
  1. build/thread_build/build_thr.sh    core with EMULATORJS_THREADS=1, RetroArch with HAVE_THREADS=1
  2. build/thread_build/build_thr2.sh   RetroArch audio queue change (part of the RetroArch patch)
  3. build/thread_build/build_thr3.sh   + thr3_patch.py: RetroArch audio catch-up (part of the patch)
  4. build/thread_build/build_thr4.sh   final link with link_t4.sh (-pthread, PTHREAD_POOL_SIZE=32,
                                        MAXIMUM_MEMORY=4294967296) and 7z package
  The RetroArch tree compiled for this file = RetroArch/ + patches/psxforge_retroarch_threads_n64aud.patch.

Questions: https://psxforge.com/open-source-licenses
