SPIDER FINAL V3 — OPEN WORLD
==========================

INSTALL
Extract the ZIP. Open the spiderfinalv3 directory in VS Code and use Live
Server, or run: python -m http.server 8000
Open http://localhost:8000/index.html. You can deploy all files to Netlify.
Do not use file://; the model loader requires HTTP. The locally bundled
Three.js libraries work without a CDN. Multiplayer requires internet access
and the original Supabase project. Use the same version with friends.

WHAT'S NEW
- Five selectable playable heroes, including the supplied Venom GLB.
- Venom's provided skeletal IK animator, combo attacks, tendrils, tongue lash,
  needle volley, shield, rage, camouflage, terror roar, leap and tendril swing.
  No part of his separate demo UI or demo arena is included.
- Momentum-based swinging restored from V1, with stronger launch, forward
  acceleration, higher speed cap, building anchors, reeling and automatic
  chaining while E is held. Release E to preserve and boost rising momentum.
  This is tuned arcade physics rather than a real-world physics simulator.
- Local original web-shot WAV, plus procedural fallback, wind, cable resonance,
  release, impact and footstep SFX. Audio starts on a user gesture.
- New angular start/pause menu, character changing in-place, separate controls
  and settings, plus multiplayer room controls.
- Police can be fought with punches, web shots, slam and Venom abilities.
  Officer takedowns are non-graphic; nearby matching officers receive combat
  messages in multiplayer (ambient police scenes remain client-local).
- Character, name, swing/zip anchor and Venom action cues broadcast in rooms.
- Original Aegis Tower: a futuristic superhero HQ with glass facade, upper
  observation deck, map marker and selectable start/fast travel.
- Original human-shaped articulated crowd meshes, six appearances, two LODs,
  instanced rendering, lazy shared route generation; existing ambient city
  interaction remains. Mobile adaptive rendering and optional 30 FPS target.
- Pause menu: controls, resume, checkpoint, graphics, SFX, FPS target, camera
  sensitivity, multiplayer, cinematic HUD and tower travel.
- Mission-free; no mission board, mission markers or required objectives.

CONTROLS
WASD / stick: move; mouse / drag: camera; Shift: sprint/dive; Space: jump
and double jump; E (hold): web/tendril swing; Q: zip; Z / ]: reel in/out;
F: web shot; C: melee; V: slam; B: barrage; K: slingshot; U: sense;
G: air trick; M: map; Y: ping; F2: cinematic HUD; ESC: pause.
1–8 weather, R recenter, T day/night cycle. Mobile buttons cover common actions.

Venom: C melee, H tendrils, J tongue lash, F needles, V slam, N shield,
P rage, O camouflage, I roar, K leap, E swing. X opens ability panel.
Mobile: ABILITIES opens the same integrated selection controls.

FILES
index.html: original character-selection style (five cards)
game.html: free-roam world, traversal and networking
models/: original extracted models plus venom.glb
js/venom-kit.js: supplied Venom rig, animator and abilities (adapted)
js/venom-integration.js: integration of rig and abilities into the city
js/crowd-models.js: custom articulated human meshes
js/swing-audio.js: procedural sound design
js/landmarks.js: original futuristic tower
js/pause-settings.js: pause controls
css/: game menu styling
vendor/: local third-party libraries

Venom model credit (from the supplied kit):
“Venom (Textured) (Rigged)” by CAPTAAINR — CC BY 4.0.
https://sketchfab.com/3d-models/venom-textured-rigged-75864609e3c84ba093ada632eb5b24d5
https://creativecommons.org/licenses/by/4.0/
The supplied model file is unchanged, with rig and effects adapted in code.

V3 smoke-check: local model loading, start, simulated swing, pause, and hero
switching. Live room-to-room multiplayer and mobile performance have not been
verified. Original Supabase service must be available.
