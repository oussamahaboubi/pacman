// start menu, drawn on the canvas like the arcade
// (loaded before index.js but only used when the game is running so its fine)

// arcade font (google fonts, loaded in index.html)
var FONT = "'Press Start 2P', monospace"
document.fonts.load("12px 'Press Start 2P'") // canvas doesnt load the font by itself

var menuTimer = 0 // counts frames, for blinking stuff
var menuItems = ["START", "DEBUG LINES", "SOUND", "HOW TO PLAY"]
var menuSelected = 0
var showHelp = false
var menuGhosts = null // made the first time the menu is drawn (Ghost class is in index.js)
var menuInfo = ["CHASES YOU", "4 TILES AHEAD", "BOTH SIDES", "SHY (8 TILES)"]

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
    c.font = "56px " + FONT
    c.fillStyle = "#3b4cff"
    c.fillText("PACMAN", cx + 4, 6 * tz + 4)
    c.fillStyle = "yellow"
    c.fillText("PACMAN", cx, 6 * tz)
    c.font = "14px " + FONT
    c.fillStyle = "white"
    c.fillText("A* GHOSTS", cx, 7.5 * tz)

    // ghosts and what they do, showing up one by one
    if (menuGhosts == null) {
        menuGhosts = []
        let names = ["blinky", "pinky", "inky", "clyde"]
        let colors = ["red", "#ffb8ff", "#00ffff", "#ffb852"]
        for (let i = 0; i < 4; i++) {
            let g = new Ghost({ position: { x: 0, y: 0 }, speed: 0, radius: tz * 0.7, player: null, name: names[i], color: colors[i] })
            g.dir = { x: 1, y: 0 }
            menuGhosts.push(g)
        }
    }
    c.font = "12px " + FONT
    c.fillStyle = "white"
    c.fillText("CHARACTER  /  TARGET", cx, 10.5 * tz)
    for (let i = 0; i < 4; i++) {
        if (menuTimer < 40 * (i + 1)) break
        let g = menuGhosts[i]
        let row = 12.5 + i * 1.8
        g.position = { x: 6, y: row - 4 - 0.3 }
        g.draw()
        c.textAlign = "start"
        c.font = "13px " + FONT
        c.fillStyle = g.color
        c.fillText(g.name.toUpperCase(), 8 * tz, row * tz)
        c.fillStyle = "white"
        c.fillText(menuInfo[i], 14 * tz, row * tz)
        c.textAlign = "center"
    }

    // pacman running away from the ghosts at the bottom
    c.save()
    c.beginPath()
    c.rect(0, 0, 28 * tz, 36 * tz) // dont draw outside the map
    c.clip()
    let runX = (menuTimer * 3) % (40 * tz) - 6 * tz
    let mouth = 0.25 * Math.PI * Math.abs(Math.sin(menuTimer * 0.15))
    c.fillStyle = "yellow"
    c.beginPath()
    c.moveTo(runX, 19.5 * tz)
    c.arc(runX, 19.5 * tz, tz * 0.7, mouth, Math.PI * 2 - mouth)
    c.fill()
    for (let i = 0; i < 4; i++) {
        let g = menuGhosts[i]
        g.position = { x: (runX / tz) - 3 - i * 1.6, y: 19.5 - 4 - 0.5 }
        g.draw()
    }
    c.restore()

    // options
    c.font = "18px " + FONT
    for (let i = 0; i < menuItems.length; i++) {
        let text = menuItems[i]
        if (i == 1) text += keys.p.pressed ? ": ON" : ": OFF"
        if (i == 2) text += soundOn ? ": ON" : ": OFF"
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
        c.font = "12px " + FONT
        c.fillStyle = "#aaa"
        c.fillText("ARROWS + ENTER", cx, 30 * tz)
    }

    c.font = "8px " + FONT
    c.fillStyle = "#888"
    c.fillText("maze generator by shaun lebron", cx, 34 * tz)
    c.textAlign = "start"
}

function drawHelp() {
    let cx = 14 * tz
    c.font = "24px " + FONT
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
        "BIG PELLET: EAT THE GHOSTS",
        "DONT GET CAUGHT",
    ]
    c.font = "12px " + FONT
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

// tapping on phones, x y are in map pixels
function menuTap(x, y) {
    if (showHelp) {
        showHelp = false
        return
    }
    for (let i = 0; i < menuItems.length; i++) {
        let itemY = 22 * tz + i * 1.8 * tz - 8
        if (Math.abs(y - itemY) < 0.9 * tz) {
            menuSelected = i
            menuChoose()
        }
    }
}

function menuChoose() {
    if (menuSelected == 0) startGame()
    if (menuSelected == 1) keys.p.pressed = !keys.p.pressed
    if (menuSelected == 2) {
        soundOn = !soundOn
        localStorage.setItem("pacman_sound", soundOn ? "on" : "off")
    }
    if (menuSelected == 3) showHelp = true
}

function startGame() {
    newGame()
    gameState = "playing"
}
