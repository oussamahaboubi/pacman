// start menu, drawn on the canvas like the arcade
// (loaded before index.js but only used when the game is running so its fine)

var menuTimer = 0 // counts frames, for blinking stuff

function drawMenu() {
    menuTimer++
    let cx = 14 * tz // middle of the map

    c.fillStyle = "black"
    c.fillRect(0, 0, 28 * tz, 36 * tz)

    c.textAlign = "center"

    // title with a blue shadow
    c.font = "bold 70px monospace"
    c.fillStyle = "#3b4cff"
    c.fillText("PACMAN", cx + 4, 6 * tz + 4)
    c.fillStyle = "yellow"
    c.fillText("PACMAN", cx, 6 * tz)
    c.font = "bold 20px monospace"
    c.fillStyle = "white"
    c.fillText("A* GHOSTS", cx, 7.5 * tz)

    // blinking text
    if (Math.floor(menuTimer / 30) % 2 == 0) {
        c.font = "bold 22px monospace"
        c.fillStyle = "white"
        c.fillText("PRESS ENTER", cx, 26 * tz)
    }

    c.font = "12px monospace"
    c.fillStyle = "#888"
    c.fillText("maze generator by shaun lebron", cx, 34 * tz)
    c.textAlign = "start"
}

function startGame() {
    newGame()
    gameState = "playing"
}
