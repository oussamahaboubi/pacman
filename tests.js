// very simple tests, no library. open tests.html
// the game is running in the background so pause it first
gameState = "paused"

var results = []

function test(name, fn) {
    try {
        fn()
        results.push({ name: name, ok: true })
    } catch (e) {
        results.push({ name: name, ok: false, msg: e.message })
    }
    // reset stuff the test could have changed
    gameover = false
}

function assert(cond, msg) {
    if (!cond) throw new Error(msg || "assert failed")
}

// fake pacman so we can put it anywhere
function fakePacman(x, y, dir) {
    return { position: { x: x, y: y - 4 }, dir: dir || { x: 1, y: 0 } }
}

function tileOf(obj) {
    return { x: ~~(obj.position.x), y: ~~(obj.position.y + 4) }
}

// ---------- tests ----------

test("closestFloorTile gives a floor tile", function () {
    let t = closestFloorTile(map.routes, { x: 0, y: 0 }) // top left is always wall
    assert(map.routes[t.y][t.x] != -1, "got a wall " + t.x + "," + t.y)
    let t2 = closestFloorTile(map.routes, { x: 50, y: 50 }) // outside the map
    assert(map.routes[t2.y][t2.x] != -1, "got a wall " + t2.x + "," + t2.y)
})

test("closestFloorTile keeps a floor tile as it is", function () {
    let floor = closestFloorTile(map.routes, { x: 1, y: 4 })
    let again = closestFloorTile(map.routes, floor)
    assert(floor.x == again.x && floor.y == again.y)
})

test("A* finds a path between two corners", function () {
    let g = new Ghost({ position: { x: 1, y: 0 }, speed: 2, radius: 10, player: fakePacman(1, 4) })
    let a = closestFloorTile(map.routes, { x: 1, y: 4 })
    let b = closestFloorTile(map.routes, { x: 26, y: 32 })
    let path = g.findPath(map.routes, a, b)
    assert(path.length > 0, "no path")
    let last = path[path.length - 1]
    assert(last.x == b.x && last.y == b.y, "path doesnt end on the target")
    // every step should be next to the one before (or a tunnel jump)
    let prev = a
    for (let i = 0; i < path.length; i++) {
        let d = Math.abs(path[i].x - prev.x) + Math.abs(path[i].y - prev.y)
        assert(d == 1 || d == 27, "step " + i + " jumps")
        prev = path[i]
    }
})

test("blinky targets pacman", function () {
    let p = fakePacman(6, 20)
    let g = new Ghost({ position: { x: 1, y: 0 }, speed: 2, radius: 10, player: p, name: "blinky" })
    let t = g.getTarget()
    assert(t.x == 6 && t.y == 20, "got " + t.x + "," + t.y)
})

test("pinky targets 4 tiles ahead", function () {
    let p = fakePacman(6, 20, { x: 0, y: -1 })
    let g = new Ghost({ position: { x: 1, y: 0 }, speed: 2, radius: 10, player: p, name: "pinky" })
    let t = g.getTarget()
    assert(t.x == 6 && t.y == 16, "got " + t.x + "," + t.y)
})

test("clyde goes to his corner when close", function () {
    let p = fakePacman(6, 20)
    let g = new Ghost({ position: { x: 8, y: 16 }, speed: 2, radius: 10, player: p, name: "clyde" })
    let t = g.getTarget()
    assert(t.x == 0 && t.y == 35, "got " + t.x + "," + t.y)
    g.position = { x: 26, y: 0 } // far away
    t = g.getTarget()
    assert(t.x == 6 && t.y == 20, "got " + t.x + "," + t.y)
})

// ghosts were getting stuck at the edge of the map when going through the tunnel
// (shaking between x=26.9 and 27 forever). try a bunch of speeds / start positions
function findTunnelRow() {
    for (let y = 0; y < map.routes.length; y++) {
        if (map.routes[y][0] != -1 && map.routes[y][27] != -1) return y
    }
    return -1
}

test("ghost goes through the tunnel (left to right side and back)", function () {
    let ty = findTunnelRow()
    assert(ty != -1, "no tunnel in this maze, reload")
    let speeds = [1, 2, 3]
    let offsets = [0, 0.1, 0.25, 0.5, 0.77]
    for (let s = 0; s < speeds.length; s++) {
        for (let o = 0; o < offsets.length; o++) {
            // going right, pacman is on the left side
            let g = new Ghost({ position: { x: 23 + offsets[o], y: ty - 4 }, speed: speeds[s], radius: 10, player: fakePacman(3, ty) })
            let crossed = false
            for (let i = 0; i < 400; i++) {
                g.update(map)
                if (g.position.x < 10) crossed = true
            }
            gameover = false
            assert(crossed, "stuck going right, speed " + speeds[s] + " start " + (23 + offsets[o]) + " x=" + g.position.x.toFixed(2))
            // going left, pacman on the right side
            g = new Ghost({ position: { x: 4 + offsets[o], y: ty - 4 }, speed: speeds[s], radius: 10, player: fakePacman(24, ty) })
            crossed = false
            for (let i = 0; i < 400; i++) {
                g.update(map)
                if (g.position.x > 17) crossed = true
            }
            gameover = false
            assert(crossed, "stuck going left, speed " + speeds[s] + " start " + (4 + offsets[o]) + " x=" + g.position.x.toFixed(2))
        }
    }
})

// found this one while testing the tunnel: a ghost coming from the right/bottom
// stops right next to pacman and never catches him (same tile because of ~~)
test("ghost catches pacman standing still (from every side)", function () {
    // find a spot with 3 floor tiles on each side
    let spot = null
    for (let y = 4; y < 33 && spot == null; y++) {
        for (let x = 3; x < 25 && spot == null; x++) {
            let ok = true
            for (let i = -3; i <= 3; i++) {
                if (map.routes[y][x + i] == -1) ok = false
            }
            if (ok) spot = { x: x, y: y }
        }
    }
    assert(spot != null, "no straight corridor found ??")
    let starts = [-3, 3]
    for (let i = 0; i < starts.length; i++) {
        let g = new Ghost({ position: { x: spot.x + starts[i], y: spot.y - 4 }, speed: 2, radius: 10, player: fakePacman(spot.x, spot.y) })
        gameover = false
        for (let f = 0; f < 200 && !gameover; f++) g.update(map)
        assert(gameover, "not caught coming from " + (starts[i] < 0 ? "left" : "right") + ", ghost x=" + g.position.x.toFixed(2))
    }
})

test("map fits in the screen and is centered", function () {
    resize()
    let mapW = 28 * tileSize * scale
    let mapH = 36 * tileSize * scale
    assert(mapW <= canvas.width + 1, "too wide " + mapW + " > " + canvas.width)
    assert(mapH <= canvas.height + 1, "too tall " + mapH + " > " + canvas.height)
    assert(offsetX > -1 && offsetY > -1, "offset negative")
    // centered: same space on both sides
    assert(Math.abs(offsetX - (canvas.width - mapW - offsetX)) < 1, "not centered x")
    assert(Math.abs(offsetY - (canvas.height - mapH - offsetY)) < 1, "not centered y")
})

test("ghosts start in the house (except blinky)", function () {
    newGame()
    gameState = "paused" // newGame doesnt start the loop but just in case
    assert(house != null, "no house found")
    assert(!blinky.inHouse, "blinky should be outside")
    let gs = [pinky, inky, clyde]
    for (let i = 0; i < gs.length; i++) {
        let t = tileOf(gs[i])
        assert(gs[i].inHouse, gs[i].name + " not in house")
        assert(map.getTile(t.x, t.y) == '_', gs[i].name + " is not on a house tile: " + t.x + "," + t.y)
    }
})

test("pacman cant go in the house (door is a wall)", function () {
    assert(map.routes[house.doorY][house.doorX] == -1)
    assert(map.routes[house.doorY][house.doorX + 1] == -1)
})

test("all ghosts get out of the house in time", function () {
    newGame()
    let gs = [pinky, inky, clyde]
    let outAt = [-1, -1, -1]
    for (let f = 0; f < 10 * fps; f++) {
        for (let i = 0; i < gs.length; i++) {
            gs[i].update(map)
            if (!gs[i].inHouse && outAt[i] == -1) outAt[i] = f
        }
    }
    gameover = false
    for (let i = 0; i < gs.length; i++) {
        assert(outAt[i] != -1, gs[i].name + " never got out")
    }
    // and in the right order
    assert(outAt[0] < outAt[1] && outAt[1] < outAt[2], "wrong order " + outAt.join(","))
    // and they are on a floor tile after
    for (let i = 0; i < gs.length; i++) {
        let t = tileOf(gs[i])
        assert(map.routes[t.y][t.x] != -1, gs[i].name + " is in a wall at " + t.x + "," + t.y)
    }
})

// finds the first power pellet in the maze
function findPowerPellet() {
    for (let y = 0; y < map.routes.length; y++) {
        for (let x = 0; x < map.routes[y].length; x++) {
            if (map.routes[y][x] == 2) return { x: x, y: y }
        }
    }
    return null
}

// puts a ghost on pacmans tile
function ghostOnPacman(g, tile) {
    g.target = fakePacman(tile.x, tile.y)
    g.position = { x: tile.x, y: tile.y - 4 }
    g.inHouse = false
}

test("the maze has power pellets", function () {
    newGame()
    gameState = "paused"
    assert(findPowerPellet() != null, "no power pellet")
})

test("eating a power pellet makes the ghosts frightened", function () {
    newGame()
    gameState = "paused"
    let p = findPowerPellet()
    player.position = { x: p.x, y: p.y - 4 }
    let before = pelletsEaten
    player.update(map)
    assert(map.routes[p.y][p.x] == 0, "pellet is still there")
    assert(pelletsEaten == before + 1, "pellet not counted")
    assert(frightTime > 0, "no frightened timer")
    let gs = allGhosts()
    for (let i = 0; i < gs.length; i++) assert(gs[i].frightened, gs[i].name + " is not frightened")
})

test("frightened mode ends after 6 seconds", function () {
    newGame()
    gameState = "paused"
    startFrightened()
    for (let f = 0; f < 6 * fps; f++) updateFrightened()
    assert(frightTime == 0, "timer still running")
    assert(!blinky.frightened && !clyde.frightened, "still frightened")
})

test("eating a frightened ghost doesnt end the game", function () {
    newGame()
    gameState = "paused"
    let tile = closestFloorTile(map.routes, { x: 1, y: 4 })
    startFrightened()
    ghostOnPacman(blinky, tile)
    let before = score
    blinky.update(map)
    assert(!gameover, "game over")
    assert(blinky.eaten, "ghost is not eaten")
    assert(!blinky.frightened, "eaten ghost is still blue")
    assert(score == before + 200, "score should be +200, was +" + (score - before))
})

test("ghost points double (200 400 800 1600)", function () {
    newGame()
    gameState = "paused"
    let tile = closestFloorTile(map.routes, { x: 1, y: 4 })
    startFrightened()
    let gs = allGhosts()
    let expected = [200, 400, 800, 1600]
    for (let i = 0; i < gs.length; i++) {
        ghostOnPacman(gs[i], tile)
        let before = score
        gs[i].update(map)
        assert(score - before == expected[i], gs[i].name + " gave " + (score - before) + " not " + expected[i])
    }
})

test("an eaten ghost doesnt kill pacman", function () {
    newGame()
    gameState = "paused"
    let tile = closestFloorTile(map.routes, { x: 1, y: 4 })
    blinky.eaten = true
    ghostOnPacman(blinky, tile)
    blinky.update(map)
    assert(!gameover, "eyes caught pacman")
})

test("a normal ghost still catches pacman", function () {
    newGame()
    gameState = "paused"
    let tile = closestFloorTile(map.routes, { x: 1, y: 4 })
    ghostOnPacman(blinky, tile)
    blinky.update(map)
    assert(gameover, "not caught")
})

test("eaten ghost goes home and comes back out of the house", function () {
    newGame()
    gameState = "paused"
    // pacman far away from the ghost
    let tile = closestFloorTile(map.routes, { x: 1, y: 4 })
    startFrightened()
    ghostOnPacman(blinky, tile)
    blinky.update(map)
    assert(blinky.eaten, "not eaten")
    blinky.target = fakePacman(26, 32) // pacman moved away
    let backAt = -1
    let outAt = -1
    for (let f = 0; f < 30 * fps; f++) {
        blinky.update(map)
        if (backAt == -1 && blinky.inHouse) backAt = f
        if (backAt != -1 && outAt == -1 && !blinky.inHouse) outAt = f
    }
    gameover = false
    assert(backAt != -1, "never got back to the house")
    assert(!blinky.eaten, "still eyes")
    assert(outAt != -1, "never came out again")
    assert(outAt > backAt, "wrong order")
    let t = tileOf(blinky)
    assert(map.routes[t.y][t.x] != -1, "ghost is in a wall at " + t.x + "," + t.y)
})

test("frightened ghosts are slower", function () {
    newGame()
    gameState = "paused"
    let g = blinky
    g.target = fakePacman(26, 32)
    g.update(map)
    let normal = g.speed
    g.frightened = true
    g.update(map)
    assert(g.speed < normal, "not slower " + g.speed + " vs " + normal)
})

test("win needs all the pellets and the power pellets", function () {
    newGame()
    gameState = "playing"
    pelletsEaten = totalPellets - 1
    let p = findPowerPellet()
    player.position = { x: p.x, y: p.y - 4 }
    player.update(map)
    assert(gameState == "win", "should be a win")
    gameState = "paused"
})

test("sound option in the menu", function () {
    let before = soundOn
    menuSelected = 2
    menuKey("Enter")
    assert(soundOn != before, "sound didnt toggle")
    soundOn = before
    localStorage.setItem("pacman_sound", before ? "on" : "off")
    menuSelected = 0
})

test("menu selection wraps around", function () {
    menuSelected = 0
    menuKey("ArrowUp")
    assert(menuSelected == menuItems.length - 1, "up from the first should go to the last")
    menuKey("ArrowDown")
    assert(menuSelected == 0, "down from the last should go to the first")
    // debug lines option toggles p
    let before = keys.p.pressed
    menuSelected = 1
    menuKey("Enter")
    assert(keys.p.pressed != before, "debug didnt toggle")
    keys.p.pressed = before
    menuSelected = 0
})

// ---------- show results ----------
let html = ""
let passed = 0
for (let r of results) {
    if (r.ok) {
        html += '<div class="ok">PASS ' + r.name + '</div>'
        passed++
    }
    else html += '<div class="fail">FAIL ' + r.name + ' -> ' + r.msg + '</div>'
}
html += "<p>" + passed + " / " + results.length + " passed</p>"
document.getElementById("results").innerHTML = html
console.log(passed + " / " + results.length + " tests passed")
