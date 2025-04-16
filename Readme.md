# Pac-Man Game

A Pac-Man game in plain JavaScript (canvas, no libraries). The maze is randomly generated every game
and the 4 ghosts use A* pathfinding to chase you, each one with its own target tile.
Press `p` in game to see what every ghost is doing.

Play it here: https://oussamahaboubi.github.io/pacman/

| Menu | Debug view (`p`) |
|---|---|
| ![menu](img/menu.jpg) | ![debug view](img/debug.jpg) |

## Features

- Playable Pac-Man character
- 4 ghosts with A* pathfinding, each one goes for a different target tile
- Procedurally generated maze (new one every game)
- Debug view: ghost paths, targets and the lines used to compute them
- Arcade style start menu (start, debug lines on/off, sound on/off, how to play)
- Fits any screen size (keeps the aspect ratio), swipe to move on phones
- Ghosts start in the ghost house and come out one by one
- Power pellets (the big blinking ones): the ghosts turn blue, slow down and wander around for 6 seconds, you can eat them (200, 400, 800, 1600)
- Eaten ghosts are just eyes, they go back to the ghost house with A* and come out again
- Sounds made with the web audio api (waka, power pellet, eating a ghost, death), can be turned off in the menu
- Score + high score (saved in the browser)

## Getting Started

You just need a browser.

1. Clone the repository:
    ```sh
    git clone https://github.com/oussamahaboubi/pacman.git
    ```
2. Open the `index.html` file in your web browser.

### Controls

- `z` `q` `s` `d` or the arrow keys: move (swipe on phone)
- `p`: show the ghost paths and targets
- `g`: toggle grid
- `x`: random wall colors
- `Escape`: pause / resume
- sound starts after your first key press or tap (browsers dont allow it before), `SOUND` in the menu turns it on/off
- `Enter`: menu / restart

### Tests

Open `tests.html` in the browser, it runs some simple tests (A*, ghost targets, the tunnel, the ghost house, power pellets, eating ghosts, resizing...)
and shows PASS / FAIL. The maze is random so reload it a few times.

## How the ghosts work

The ghosts use the A* pathfinding algorithm (Manhattan distance, the tunnel is taken into account) to navigate the maze.
A* always does the same thing, the only difference between the ghosts is the target tile they give it:

- **Blinky** (red): pacman's tile
- **Pinky** (pink): 4 tiles in front of pacman, to cut him off
- **Inky** (cyan): take the tile 2 in front of pacman and double the vector from blinky to it, so he comes from the other side
- **Clyde** (orange): chases pacman when he's more than 8 tiles away, otherwise goes back to his corner

If a target falls inside a wall it takes the closest floor tile.

After a power pellet the ghosts are frightened for 6 seconds (they flash at the end): the target is a random tile
instead, they move slower and pacman can eat them. An eaten ghost is only eyes, it is faster and its target is the tile
above the door of the house. When it gets there it goes back inside, waits a bit and leaves with the same code as at the start.
The house is a wall for A*, so the ghosts leave it by just going to the door and straight up.

## Files

- `index.js`: game loop, player, ghosts, A*
- `menu.js`: start menu
- `sounds.js`: the beeps (web audio)
- `Map.js`, `mapgen.js`, `colors.js`: maze generation and drawing (see credits)
- `tests.html` / `tests.js`: the tests

## Credits

- The maze generator and the maze drawing are **not my code**: `mapgen.js`, `Map.js` and `colors.js` come from
  the [tetris folder](https://github.com/shaunlebron/pacman-mazegen/tree/master/tetris) of Shaun Lebron's
  [Pac-Man Maze Generation](https://shaunlebron.github.io/pacman-mazegen/) research.
  The wall drawing in `Map.js` comes from his pacman.js remake. I only changed the wall colors and added the
  routes grid / pellets in `Map.js`.
- `colors.js` itself is based on [mjijackson's color conversion code](http://mjijackson.com/2008/02/rgb-to-hsl-and-rgb-to-hsv-color-model-conversion-algorithms-in-javascript).
- Font: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) from Google Fonts.
- Pac-Man and the ghost names belong to Bandai Namco, this is just a student project.

## License

My own code (game, ghosts, A*, menu, tests) is under the MIT License.
The files from pacman-mazegen belong to Shaun Lebron, check his repo for those.
