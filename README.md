# Interactive 3D Island and Ship Environment

CSCI452 Computer Graphics - Fall 2026 - Phase 1

A Three.js scene with a small tropical island surrounded by sailing ships on animated water. The camera can be moved freely and objects can be clicked.

## File structure
| File | Purpose |
|---|---|
| `index.html` | Page entry point; loads Three.js (import map) and `js/main.js` |
| `style.css` | Full-screen canvas and info box styling |
| `js/main.js` | Scene, camera, renderer, lights, shadows, OrbitControls, raycasting, animation loop |
| `js/water.js` | Creates the sea plane and animates its waves |
| `js/island.js` | Builds the island, palm trees, rock and treasure chest |
| `js/ship.js` | Builds one sailing ship (hull, bow, mast, sail) |
| `assets/sand.png` | External PNG texture used on the island |
| `github_link.txt` | Link to the GitHub repository |

## Dependencies
- **Three.js r160** and **OrbitControls**, loaded automatically from the jsDelivr CDN (needs an internet connection). No installation required.
- A modern browser with WebGL (Chrome, Edge, Firefox).
- A small local web server (ES modules and textures do not work when opening the file directly).

## Setup and run
1. Download or clone the repository and open a terminal in the project folder.
2. Start a local server with **one** of:
   - `python -m http.server 8000`
   - `npx serve`
   - VS Code extension **Live Server** -> right-click `index.html` -> *Open with Live Server*
3. Open `http://localhost:8000` in your browser.

## Controls
| Input | Action |
|---|---|
| Left mouse drag | Rotate camera |
| Right mouse drag | Pan camera |
| Mouse wheel | Zoom |
| Click a ship | Change its sail colour |
| Click the treasure chest | Open / close the lid |

## Requirements covered
- Geometries: Box, Sphere, Cylinder, Cone, Torus, Plane
- Materials: MeshBasicMaterial (sun), MeshLambertMaterial (trees, sails), MeshPhongMaterial (water, hull, sand, chest)
- Lights: AmbientLight + DirectionalLight (with shadows, PCFSoftShadowMap)
- Texture: `assets/sand.png`
- Animation: ships orbit and bob, water waves move (no user input needed)
- Raycasting: click ships / chest
- OrbitControls for camera
