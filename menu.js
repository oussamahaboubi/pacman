// start menu, drawn on the canvas like the arcade
// (loaded before index.js but only used when the game is running so its fine)

var menuTimer = 0 // counts frames, for blinking stuff
var menuItems = ["START", "DEBUG LINES", "HOW TO PLAY"]
var menuSelected = 0
var showHelp = false

function drawMenu() {
    menuTimer++
    let cx = 14 * tz // middle of the map

    c.fillStyle = "black"
    c.fillRect(0, 0, 28 * tz, 36 * tz)

    c.textAlign = "center"

    if (showHelp) {
        drawHelp()
        c.textAlign = "start"
        return
    }

    // title with a blue shadow
    c.font = "bold 70px monospace"
    c.fillStyle = "#3b4cff"
    c.fillText("PACMAN", cx + 4, 6 * tz + 4)
    c.fillStyle = "yellow"
    c.fillText("PACMAN", cx, 6 * tz)
    c.font = "bold 20px monospace"
    c.fillStyle = "white"
    c.fillText("A* GHOSTS", cx, 7.5 * tz)

    // options
    c.font = "bold 24px monospace"
    for (let i = 0; i < menuItems.length; i++) {
        let text = menuItems[i]
        if (i == 1) text += keys.p.pressed ? ": ON" : ": OFF"
        let y = 22 * tz + i * 1.8 * tz
        if (i == menuSelected) {
            c.fillStyle = "yellow"
            // little pacman next to the selected one
            let px = cx - 150
            let mouth = 0.25 * Math.PI * Math.abs(Math.sin(menuTimer * 0.15))
            c.beginPath()
            c.moveTo(px, y - 8)
            c.arc(px, y - 8, 10, mouth, Math.PI * 2 - mouth)
            c.fill()
        }
        else c.fillStyle = "white"
        c.fillText(text, cx, y)
    }

    // blinking text
    if (Math.floor(menuTimer / 30) % 2 == 0) {
        c.font = "bold 16px monospace"
        c.fillStyle = "#aaa"
        c.fillText("ARROWS + ENTER", cx, 30 * tz)
    }

    c.font = "12px monospace"
    c.fillStyle = "#888"
    c.fillText("maze generator by shaun lebron", cx, 34 * tz)
    c.textAlign = "start"
}

function drawHelp() {
    let cx = 14 * tz
    c.font = "bold 30px monospace"
    c.fillStyle = "yellow"
    c.fillText("HOW TO PLAY", cx, 6 * tz)
    let lines = [
        "ZQSD / ARROWS / SWIPE : MOVE",
        "ESCAPE : PAUSE",
        "P : GHOST PATHS + TARGETS",
        "G : GRID",
        "X : RANDOM WALL COLORS",
        "",
        "EAT ALL THE PELLETS",
        "DONT GET CAUGHT",
    ]
    c.font = "16px monospace"
    c.fillStyle = "white"
    for (let i = 0; i < lines.length; i++) {
        c.fillText(lines[i], cx, 10 * tz + i * 1.5 * tz)
    }
    if (Math.floor(menuTimer / 30) % 2 == 0) {
        c.fillStyle = "#aaa"
        c.fillText("ENTER TO GO BACK", cx, 30 * tz)
    }
}

// keys when in the menu
function menuKey(key) {
    if (showHelp) {
        if (key == "Enter" || key == "Escape") showHelp = false
        return
    }
    if (key == "ArrowUp" || key == "z") {
        menuSelected--
        if (menuSelected < 0) menuSelected = menuItems.length - 1
    }
    if (key == "ArrowDown" || key == "s") {
        menuSelected++
        if (menuSelected >= menuItems.length) menuSelected = 0
    }
    if (key == "Enter") menuChoose()
}

function menuChoose() {
    if (menuSelected == 0) startGame()
    if (menuSelected == 1) keys.p.pressed = !keys.p.pressed
    if (menuSelected == 2) showHelp = true
}

function startGame() {
    newGame()
    gameState = "playing"
}
