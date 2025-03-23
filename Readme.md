# Pac-Man Game

This project is a Pac-Man game implemented in JavaScript. It features a playable Pac-Man character, ghosts with A* pathfinding, and a procedurally generated maze.

## Features

- Playable Pac-Man character
- 4 ghosts with A* pathfinding, each one goes for a different target tile
- Procedurally generated maze
- Adjustable game settings (e.g., grid visibility, wall colors)
- Arcade style start menu (start, debug lines on/off, how to play)
- Fits any screen size (keeps the aspect ratio), swipe to move on phones
- Ghosts start in the ghost house and come out one by one
- Score + high score (saved in the browser)

## Getting Started

### Prerequisites

- A modern web browser

### Installation

You can Try it out here: https://da-hater.github.io/pacman/

1. Clone the repository:
    ```sh
    git clone https://github.com/your-username/pacman-game.git
    ```
2. Open the `index.html` file in your web browser.

### Tests

Open `tests.html` in the browser, it runs some simple tests (A*, ghost targets, the tunnel, the ghost house, resizing...)
and shows PASS / FAIL. The maze is random so reload it a few times.

### Controls

- `z`: Move up
- `q`: Move left
- `s`: Move down
- `d`: Move right
- `x`: Change wall colors
- `g`: Toggle grid visibility
- arrow keys work too
- `p`: Show the ghost paths and targets
- `Escape`: Pause/Resume the game
- `Enter`: menu / restart

## References

This project uses the [Pac-Man Maze Generation](https://shaunlebron.github.io/pacman-mazegen/) by Shaun Lebron for maze generation.
The wall drawing in `Map.js` also comes from his [pacman](https://github.com/shaunlebron/pacman) remake.
`colors.js` is from [mjijackson](http://mjijackson.com/2008/02/rgb-to-hsl-and-rgb-to-hsv-color-model-conversion-algorithms-in-javascript).

## Algorithms

The ghosts in this game use the A* pathfinding algorithm to navigate the maze and chase the player.
A* always does the same thing, the only difference between the ghosts is the target tile they give it:

- **Blinky** (red): pacman's tile
- **Pinky** (pink): 4 tiles in front of pacman, to cut him off
- **Inky** (cyan): take the tile 2 in front of pacman and double the vector from blinky to it, so he comes from the other side
- **Clyde** (orange): chases pacman when he's more than 8 tiles away, otherwise goes back to his corner

If a target falls inside a wall it takes the closest floor tile.
Press `p` to see each ghost's path, its target and the lines used to compute it.

## License

This project is licensed under the MIT License.