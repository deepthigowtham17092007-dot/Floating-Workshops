# The Floating Workshops

A small 2D platform game set in a workshop suspended above the clouds. Explore two overlapping dimensions, complete two repair levels, and assemble workshop parts to restore the Sky dock and its phase engine.

The game also includes optional puzzle hints, toggleable sound effects, and completion screens with part totals and replay options. The interface adapts to desktop and mobile screens.

## Run the game

No build step or package installation is required. Open `index.html` in a modern browser. For local development, open the project folder in VS Code and use a static file server such as the Live Server extension.

The game opens with a **How to Play** guide covering controls, dimensions, collecting parts, and both level goals. Collapse it with its heading when you are ready for more room to play.

## Controls

| Key | Action |
| --- | --- |
| `A` / `D` or Left / Right Arrow | Move |
| `Space`, `W`, or Up Arrow | Jump |
| `E` | Switch between Orange and Blue dimensions |
| `F` | Assemble one collected part while standing at the assembly bench |
| Sound button | Mute or unmute sound effects; the setting stays the same across levels |
| Replay button | Replay the completed level |
| `R` | Restart the current level |

## Puzzle hints

Select **Get a Hint** at any time for a clue about the next missing part, which dimension to switch to, or how to assemble collected parts. Hints appear above the game and do not pause or cover gameplay. Press `E` to switch between Orange and Blue; only platforms in the active dimension are solid.

## Objective

**Level 1 – Restore the Skydock:** Collect all four glowing parts. Orange and Blue each contain two parts, and their platforms are only solid in the matching dimension. Follow the drifting Orange lift, Blue lift, and raised docks across the workshop; the lifts slow down and pause at the ends of their tracks, then glide back. Return to the shared assembly bench on the right side of the workshop and press `F` once for each collected part.

Completing Level 1 unlocks **Level 2 – Repair the Blue Phase Engine**. Follow the alternating Orange and Blue platforms around the engine. Collect the Resonance crystal and Phase coil in the Blue dimension, then assemble both at the bench. The completion screen shows your collected and assembled totals and lets you continue to the next level or replay the completed level. The progress bar tracks collected parts and completed assemblies for the current level. Use the **Restart Level** button or press `R` to restart the current level; unlocked levels remain available.

## Files

- `index.html` contains the game page and HUD.
- `style.css` contains the responsive layout and interface styling.
- `script.js` contains the canvas rendering, controls, platform physics, dimensions, sound, collectibles, and game progression.

## Verification

No automated test runner is configured. Check JavaScript syntax with `node --check script.js`. Browser checks cover movement and jumping, dimension-specific platforms and moving lifts, hints, sound controls, part collection and assembly, both level transitions, restart and replay, and mobile layouts at 320px and 390px.
