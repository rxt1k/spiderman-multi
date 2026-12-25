SPIDER FINAL V9 — OPEN WORLD
==========================

INSTALL
Extract the ZIP. Open the spiderfinalv9 directory in VS Code and use Live
Server, or run: python -m http.server 8000
Open http://localhost:8000/index.html. You can deploy all files to Netlify.
Do not use file://; the model loader requires HTTP. The locally bundled
Three.js libraries work without a CDN. Multiplayer requires internet access
and the original Supabase project. Use the same version with friends.

WHAT'S NEW IN V9
- Completely restyled live-world title and pause menus.
- New persistent unified gameplay HUD reads the actual player health and
  secret hero energy. V9 settings start with HUD visible and shake disabled.
  Pause > Settings has a camera shake strength slider.
- Flash has layered animation poses for running, falling, landing, flight,
  phase, sprint/dash, punch, lightning, overcharge, storm, dome, vortex,
  leap, grab/throw and time powers. V8 lightning effects remain.
- Civilian and officer damage is capped and paced by cooldowns. Added
  stagger and staged falling animation; health and damage events remain
  synchronized via the existing networking messages.
- Six new downtown/suburban destinations: Central Park (animated fountain),
  Metro Terminal (moving train display), Market District, Skyline Galleria,
  Sports Commons and Cultural Centre. New start and map/pause destinations.
- The original V4 Spider-Man traversal solver is byte-for-byte unchanged.

MULTIPLAYER ACCOUNT RECOVERY
Project reference: qmqahairbydgpeektmda
Project URL: https://qmqahairbydgpeektmda.supabase.co
Dashboard: https://supabase.com/dashboard/project/qmqahairbydgpeektmda
Sign into the dashboard using your possible Supabase email/GitHub accounts.
Check which organization contains the matching project reference. The game
does not contain the account owner's email or credentials.
Keep the existing project if it is active. If unavailable, create your own
new project and replace SB_URL and SB_KEY in game.html with its project URL
and public anon/publishable key. Never use the service-role key in a browser.
Deploy the same V9 version for everyone. Live rooms have not been verified.

V8 FEATURE SET
- Flash source effects restored: original layered electrical body arcs, trails,
  sparks, expanding rings, blue overcharge and storm bolts. Thick instanced
  luminous cores, glow halo, afterimages and crackle audio improve visibility.
- Flash starts at street level by default; Shift sprints, [ and ] adjust the
  sprint limit, tight fast circles trigger vortex. E phases through obstacles.
- Batman rooftop grapple, gliding, animated batarang, smoke and melee poses.
- Revised camera obstruction handling, especially during fast movement.
- Three procedural facade families and animated full-length waterfront with
  additional road bridges. Map uses actual building footprints, parks and
  waterfront; click to select a destination and confirm travel.
- Articulated near-crowd elbows/knees, walking and police poses, instanced LOD.
- Restyled compact HUD, map and menu accents. Spider/Venom physics retained.

V7 FEATURE SET
- Hidden playable heroes: open Character, type flash or batman in the
  access-code field, then Unlock. Also available under Pause > Change
  Character. Unlocked suits persist locally. Both use supplied static models
  with procedural skeletal animation. Other players receive their model ID
  and power visuals through the existing multiplayer channel.
- Flash: Shift sprint, E phase (mobile Phase button), Q slow time, F dash,
  R vortex, G slam, C chain lightning, V storm, Z overcharge, T flight,
  B blink, X Tesla dome, H or click punch, J grab/throw, U throw lightning,
  Y freeze time and N leap. Charge regenerates. Slow/freezing is strongest
  in solo play; network movement stays live, and cars/police are client-local.
- Batman: E grapple, Q glide, F batarang, C or click melee, V ground strike,
  B smoke, U detective vision, N leap. The Batman weather NPC is disabled
  when playing as Batman. Both characters have mobile ability menus.
- Twelve civilian looks with clothing/accessories, human silhouettes and LOD,
  matching detailed uniformed police. New compact upper-center health and charge HUD.
- New transit station, market and civic district, map markers and fast travel.
- Stylized procedural layered sky, sunset palettes, wet roads, snow-covered
  nearby roofs, animated rain/splash particles and existing eight weather modes.
- Existing Spider/Venom swing solver retained; no missions added.
- Models: Flash supplied by user; source demo credits "flash riggeado" by
  jondaewoong (CC BY 4.0). Its procedural rig is adapted from the supplied
  Flash HTML. Batman uses existing game GLB and its existing rig.
- All participants should deploy the same version. Live multiplayer and
  physical-device performance have not been measured.

PREVIOUS FEATURE SET
- Five selectable playable heroes, including the supplied Venom GLB.
- Venom's provided skeletal IK animator, combo attacks, tendrils, tongue lash,
  needle volley, shield, rage, camouflage, terror roar, leap and tendril swing.
  No part of his separate demo UI or demo arena is included.
- V4 traversal engine replaces the V3 swinging solver, while keeping the
  rest of the game. Building-face anchors are selected by visibility, heading,
  elevation and a short predicted movement path.
- Unilateral cable distance constraint with tangential pumping, automatic
  chaining on rising arcs, preserved release velocity, high-speed air control,
  stronger ground launch and low-clearance reeling. Swing cap is 112 m/s,
  free-flight cap is 104 m/s (existing slingshot can exceed these).
- Collision prediction and swept collision, wall sliding, stabilized swing
  heading, smooth pose transitions and speed-based camera FOV. Traversal is
  stepped at up to 120 Hz and is independent of spider-sense slow motion.
- Real surfaces only: when too high or far from buildings, the player remains
  airborne until an eligible facade is in range; no invisible sky anchors.
  This is original assisted arcade pendulum physics, not a literal simulator.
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
and double jump; E (hold): launch and chain web/tendril swings; release E on the rise to carry momentum; Q: zip; Z / ]: reel in/out;
F: web shot; C: melee; V: slam; B: barrage; K: slingshot; U: sense;
G: air trick; M: map; Y: ping; F1: controls; F2: cinematic HUD; ESC: pause.
1–8 weather, R recenter, T day/night cycle. Mobile buttons cover common actions.

Venom: C melee, H tendrils, J tongue lash, F needles, V slam, N shield,
P rage, O camouflage, I roar, K leap, E swing. X opens ability panel.
Mobile: ABILITIES opens the same integrated selection controls.

FILES
index.html: direct game entry; game.html hosts the unified menu
game.html: free-roam world, traversal and networking
models/: original extracted models, venom.glb and flash.glb
js/venom-kit.js: supplied Venom rig, animator and abilities (adapted)
js/venom-integration.js: integration of rig and abilities into the city
js/crowd-models.js: custom articulated human meshes
js/swing-audio.js: procedural sound design
js/traversal.js: unchanged V4 swinging physics, anchor selection and collision
js/hero-motion.js: character-specific procedural animation poses
js/flash-effects.js: adapted supplied Flash visual effects and electrical SFX
js/secret-heroes.js: hidden hero movement and power integration
js/combat-fx.js: pooled blood and impact effects
js/landmarks.js: original futuristic tower
js/pause-settings.js: pause controls
css/: game menu styling
vendor/: local third-party libraries

Venom model credit (from the supplied kit):
“Venom (Textured) (Rigged)” by CAPTAAINR — CC BY 4.0.
https://sketchfab.com/3d-models/venom-textured-rigged-75864609e3c84ba093ada632eb5b24d5
https://creativecommons.org/licenses/by/4.0/
The supplied model file is unchanged, with rig and effects adapted in code.

V9 includes source checks only; actual device performance and live multiplayer
are not verified. No guarantee of bug-free operation.

Original supplied model credits:
Models via Sketchfab: “Low poly spiderman” by Captain Capsule (CC-BY 4.0) · “Spiderindia” by FaLiCreative (CC-BY 4.0) · “Miles Morales (Across The Spiderverse)” by Tigerar1 · “Spider- Gwen” by Bully Magraptor (CC-BY 4.0). Optimized & re-rigged for this game.
