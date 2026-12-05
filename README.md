# The Floating Workshops

A small 2D platform game set in a workshop suspended above the clouds. Explore two overlapping dimensions, collect four workshop parts, and assemble them to restore the Sky dock.

## Run the game

No build step or package installation is required. Open `index.html` in a modern browser. For local development, open the project folder in VS Code and use a static file server such as the Live Server extension.

## Controls

| Key | Action |
| --- | --- |
| `A` / `D` or Left / Right Arrow | Move |
| `Space`, `W`, or Up Arrow | Jump |
| `E` | Switch between Orange and Blue dimensions |
| `F` | Assemble one collected part while standing at the assembly bench |
| Sound button | Turn sound effects on or off |
| Restart button | Start a new run after completing the workshop |
| `R` | Restart from the completion screen |

## Objective

Collect all four glowing parts. Orange and Blue each contain two parts, and their platforms are only solid in the matching dimension. The drifting platforms carry the player while standing on them. Once every part is collected, return to the shared assembly bench on the right side of the workshop and press `F` four times. Assemble all four parts to complete the level.

## Files

- `index.html` contains the game page and HUD.
- `style.css` contains the responsive layout and interface styling.
- `script.js` contains the canvas rendering, controls, platform physics, dimensions, sound, collectibles, and game progression.
