# Pirate Island Adventure (Phase 2)

CSCI452 Computer Graphics - Fall 2026 - Final project (Three.js)

You are stranded on a tropical island. Walk through the island in first person, find and board a ship, fight the pirate ships that guard the big main island, land on it and open the **pirate coin treasure chest**.

## Story / game flow
1. **Start island (on foot, first person):** explore, walk past palm trees and over a hill until you see the ship and pier on the shore.
2. **Board the ship** (press `E` near it). You now sail in first person from the ship's bow.
3. **Fight:** three pirate ships patrol around the main island. They chase you and shoot. Aim with the mouse, fire with `Space` / left click. Each pirate ship sinks after 3 hits. You have 100 hull points; each enemy hit costs 12.
4. **Land** on the main island in the middle (press `E` near the shore).
5. **Collect gold coins** on the way and follow the **golden beam** to the treasure chest. Press `E` next to it to win.

## Controls
| Key / input | Action |
|---|---|
| `W A S D` | Walk (on foot) / sail (on ship: W faster, S slower, A left, D right) |
| `Shift` | Sprint (on foot) |
| Mouse | Look around (click the Start button first; `Esc` pauses) |
| `E` | Board ship / go ashore / open chest |
| `Space` or left click | Fire cannon (on ship) |
| `T` | Skip 3 hours ahead in the day/night cycle |
| `C` | Free camera with **OrbitControls** (rotate / pan / zoom), press `C` again to return |

## How to run
1. Download or clone the repository and open a terminal in the project folder.
2. Start a local server (one of):
   - `python -m http.server 8000`
   - `npx serve`
   - VS Code extension *Live Server* -> *Open with Live Server*
3. Open `http://localhost:8000` in Chrome / Edge / Firefox (internet needed: Three.js r160 loads from the jsDelivr CDN).

## Files
| File | Purpose |
|---|---|
| `index.html` / `style.css` | Page, HUD (objective, health, prompts) and start/pause/end screen |
| `js/main.js` | Scene, camera, renderer, lights, shadows, input, game states, interactions, main loop |
| `js/mountains.js` | Ring of mountains around all the islands (edge of the world, ships cannot pass) |
| `js/daynight.js` | Day/night cycle: sun, moon, stars, sky/fog/sea colours, light intensities |
| `js/terrain.js` | Builds one island: displaced terrain mesh with vertex colours, `heightAt()`, palms, rocks, bushes |
| `js/props.js` | Palm, rock, bush, coin, treasure chest, pier, sky dome, clouds |
| `js/ship.js` | Pirate ship model (player = brown/white, enemy = black/red) |
| `js/water.js` | Large animated sea that follows the player |
| `js/combat.js` | Cannonballs, hit detection with raycasting, splashes, visible ray lines |
| `js/enemies.js` | Enemy ship AI: patrol, chase, shoot, sink |
| `js/hud.js` | Helpers that update the HTML overlay |
| `js/utils.js` | Seeded random numbers, smoothstep, wave function, angle helper |
| `assets/sand.png`, `assets/wood.png` | External PNG textures |

## Three.js features used (for the requirements)
- **Geometries:** Plane (sea, terrain), Cylinder (trunks, mast, cannons, coins), Box (ships, chest, pier, palm leaves), Sphere (cannonballs, sun, clouds), Dodecahedron (rocks), Icosahedron (bushes).
- **Materials:** `MeshBasicMaterial` (sun, sky, clouds, golden beam), `MeshLambertMaterial` (terrain, trees, sails), `MeshPhongMaterial` (water, hulls, chest, coins, cannonballs).
- **Lights:** `AmbientLight`, `HemisphereLight`, `DirectionalLight` x2 (sun with soft shadows that follow the player, and blue moonlight), `PointLight`s (chest, ship lantern, hit flash). All intensities change with the day/night cycle. `ACESFilmicToneMapping` is used for natural brightness.
- **Textures:** `sand.png` on the terrain, `wood.png` on ships, pier and chest.
- **Animation (continuous):** waves, ships bobbing/patrolling, spinning coins, drifting clouds.
- **OrbitControls:** free camera (`C`).
- **Raycasting:** (1) wall/tree collision while walking, same pattern as the lab (`colliders`, `collisionDistance`); (2) crosshair hover highlight using emissive colour; (3) cannonball hit detection along each ball's path; (4) after a hit, a red primary ray and a yellow *reflected* ray are drawn (ray-tracing idea from the lab).

## New in this version
- **Mountain walls:** a ring of snow-capped mountains surrounds the whole archipelago. Ships stop at its beach and cannonballs stop against it.
- **Day and night cycle:** one day lasts 4 minutes (press `T` to skip 3 hours). The sun and moon cross the sky, the sky/fog/sea change colour, stars appear at night, ship lanterns light up and the treasure beam glows brighter. The clock is shown on the HUD.
- **Hit rays:** when a cannonball hits a ship, a thick glowing **red primary ray** is drawn from the cannon to the hit point and a **yellow reflected ray** bounces away from the hull (reflection of the ray around the surface normal). The hit also creates a flash, shock ring, sparks, smoke, a light flash and an on-screen "HIT!" / "SHIP SUNK!" message. Sinking ships explode.
