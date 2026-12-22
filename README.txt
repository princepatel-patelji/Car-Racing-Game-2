PRINCE 3D DRIVING — Drive. Earn. Unlock. Explore.
Created by Prince

==================================================
HOW TO PLAY
==================================================
1. Extract this zip into a folder.
2. Open `index.html` in Chrome / Edge / Firefox for the FULL Three.js WebGL 3D game.
   (Needs internet once to load Three.js CDN + Google Fonts; auto-falls back to jsdelivr if cdnjs fails.)
3. If you are completely OFFLINE, open `prince-drive.html` directly!
   It is a 100% zero-CDN single-file 3D-perspective highway edition that shares your saved coins & cars.

==================================================
FILES INCLUDED
==================================================
- index.html        Full 3D game (all screens, HUD, overlays, toasts completed & fixed)
- style.css         Premium dark navy / electric blue / gold responsive 3D UI
- script.js         Fixed & upgraded Three.js 3D engine, physics, garage, missions, audio
- prince-drive.html Fully rebuilt zero-CDN offline 3D-perspective edition
- README.txt        This guide

==================================================
CONTROLS
==================================================
Keyboard:
  W / Up Arrow       Accelerate (Gas)
  S / Down Arrow     Brake / Reverse
  A / Left Arrow     Steer Left
  D / Right Arrow    Steer Right
  SHIFT / N          Nitro Boost (NOS)
  SPACE              Handbrake / Drift
  C                  Switch Camera (Chase / Close / Far / Hood)
  ESC / P            Pause / Resume

Mobile / Touch:
  On-screen buttons for Left, Right, Gas, Brake, Handbrake, Nitro, Camera, Mute & Pause.

==================================================
KEY FIXES & UPGRADES DONE
==================================================
- Completed truncated index.html (Settings, About, Profile dashboard, HUD, Touch, Pause, Summary, Toasts, script tag).
- Fixed critical physics crash bugs (`p.userData.speed` -> `player.speed`, `t.userData.hitCd` -> `t.hitCd`).
- Fixed car & traffic 3D orientation (front now faces -Z down the road instead of sideways!).
- Fixed traffic spawn math bug so cars always spawn ahead with safe lane spacing.
- Fixed coin glow material (`SpriteMaterial`), debounce cancel (`saveNow`), 0x0 shadowMap crash, and low-quality hiding all buildings.
- Fixed restart bug (now resets speed, chunks, camera, nitro, combo, sky dome, particles & mission props).
- Fixed Garage live 3D turntable preview (reverts if you go back without equipping; custom paint dots shown everywhere).
- Fixed Parking bay (clear of traffic, glowing green/gold markers, P sign, floating arrow, hold-to-park progress bar).
- Added Nitro Boost (NOS) with flames, speed lines, FOV punch & turbo audio.
- Added Near-Miss bonus (+25 coins, +nitro, combo streak, floating popup & chime).
- Added Coin line patterns with sparkle bursts & combo pitch ramp.
- Added Day / Sunset / Night skies with dynamic sky dome, neon rooftops & headlight ground beams.
- Added 4 Camera angles (Chase / Close / Far / Hood) + smooth Menu & Garage showroom camera.
- Added upgraded multi-part 3D models for all 6 cars + varied traffic (including taxis, SUVs & vans).
- Added spark/smoke/nitro particle system & procedural tire screech + nitro whoosh audio.
- Added HUD quick buttons (Camera, Mute, Pause), clean/crashed shield badge & Profile XP bar.
- Completely rebuilt broken `prince-drive.html` into a fun, playable zero-CDN offline edition.
