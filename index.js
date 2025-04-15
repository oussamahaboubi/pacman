const canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')
// canvas.width = innerWidth
// canvas.height = innerHeight
var scale = 1 // the map is drawn at 25px tiles then scaled to fit the screen
var offsetX = 0
var offsetY = 0
var show_grid = false
const fps = 60
var gameover=false
var score = 0;
var totalPellets = 0;
var pelletsEaten = 0; // score isnt the same anymore (ghosts give points) so count them

function playAudio(fileName) {
    var audio = new Audio(fileName);
    // Play the audio
    audio.play();
}

var highScore = Number(localStorage.getItem("pacman_high")) || 0

function updateScore() {
    // document.getElementById('score').innerText = `Score: ${score}`;
    if (score > highScore) {
        highScore = score
        localStorage.setItem("pacman_high", highScore)
    }
}

// score at the top like the arcade (rows 0-2 of the map are empty)
function drawHud() {
    c.font = "14px " + FONT
    c.fillStyle = "white"
    c.textAlign = "start"
    c.fillText("SCORE", 1 * tz, 1.2 * tz)
    c.fillText(String(score).padStart(6, "0"), 1 * tz, 2.4 * tz)
    c.textAlign = "center"
    c.fillText("HIGH SCORE", 14 * tz, 1.2 * tz)
    c.fillText(String(highScore).padStart(6, "0"), 14 * tz, 2.4 * tz)
    // hint at the bottom
    c.font = "9px " + FONT
    c.fillStyle = "#888"
    c.fillText("ESC PAUSE   P DEBUG   G GRID", 14 * tz, 35 * tz)
    c.textAlign = "start"
}

function checkWin() {
    if (pelletsEaten === totalPellets) {
        gameState = "win"
    }
}

const keys = {
    z: { pressed: false },
    q: { pressed: false },
    d: { pressed: false },
    s: { pressed: false },
    p: { pressed: false },
    esc: { pressed: false }
}
let laskey = ''

// frightened mode (after a power pellet)
var frightTime = 0 // frames left
var frightFrames = 6 * fps
var ghostCombo = 0 // ghosts eaten with this pellet, 200 400 800 1600

function allGhosts() {
    return [blinky, pinky, inky, clyde]
}

function startFrightened() {
    frightTime = frightFrames
    ghostCombo = 0
    let gs = allGhosts()
    for (let i = 0; i < gs.length; i++) {
        if (!gs[i].eaten) {
            gs[i].frightened = true
            gs[i].wanderTile = null
        }
    }
}

// eating a ghost: 200, then 400, 800, 1600 with the same pellet
var popup = null // the points shown where the ghost was eaten
function eatGhost(g) {
    ghostCombo++
    let points = 200
    for (let i = 1; i < ghostCombo; i++) points = points * 2
    score += points
    updateScore()
    soundEatGhost()
    g.frightened = false
    g.eaten = true
    popup = { x: g.position.x, y: g.position.y, text: String(points), timer: fps }
}

function drawPopup() {
    if (popup == null) return
    popup.timer--
    if (popup.timer <= 0) {
        popup = null
        return
    }
    c.font = "10px " + FONT
    c.fillStyle = "#00ffff"
    c.textAlign = "center"
    c.fillText(popup.text, w / 2 + tz * popup.x + tz / 2, tz * popup.y + tz * 4 + tz / 2)
    c.textAlign = "start"
}

function updateFrightened() {
    if (frightTime <= 0) return
    frightTime--
    if (frightTime == 0) {
        let gs = allGhosts()
        for (let i = 0; i < gs.length; i++) gs[i].frightened = false
    }
}
//ghost house coordinates: x: 11 - 16 y: 14 - 16


class PriorityQueue {
  constructor() {
    this.elements = [];
  }

  enqueue(element, priority) {
    this.elements.push({ element, priority });
    this.elements.sort((a, b) => a.priority - b.priority);
  }

  dequeue() {
    return this.elements.shift().element;
  }

  isEmpty() {
    return this.elements.length === 0;
  }
}



// targets can end up inside a wall or outside the map (A* cant go there)
// so just take the closest floor tile, checks the whole grid but its small so whatever
function closestFloorTile(grid, tile) {
    let best = null
    let bestDist = 100000
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (grid[y][x] == -1) continue
            let d = (x - tile.x) * (x - tile.x) + (y - tile.y) * (y - tile.y)
            if (d < bestDist) {
                bestDist = d
                best = { x: x, y: y }
            }
        }
    }
    return best
}

class Player {
    constructor({ position, speed, radius }) {
        this.position = position
        this.speed = speed * tz / (10 * fps)
        this.velocity = { x: 0, y: 0 }
        this.radius = radius
        this.color = "yellow"
        this.vertical = false
        this.turn = 0 // 0 no turn 1: starboard -1 : port (wanna turn)
        // this.direction="right"
        this.dir = { x: 1, y: 0 } // last direction pacman moved
        this.frame = 0 // for the mouth animation
    }
    draw() {
        c.beginPath()
        let pacman_pos = { x: w / 2 + tz * this.position.x + tz / 2, y: tz * this.position.y + tz * 4 + tz / 2 }
        // mouth opens and closes while moving
        if (this.velocity.x != 0 || this.velocity.y != 0) this.frame++
        let mouth = 0.25 * Math.PI * Math.abs(Math.sin(this.frame * 0.15))
        let angle = Math.atan2(this.dir.y, this.dir.x)
        c.moveTo(pacman_pos.x, pacman_pos.y)
        c.arc(pacman_pos.x, pacman_pos.y, this.radius, angle + mouth, angle + Math.PI * 2 - mouth)
        c.fillStyle = this.color
        c.fill()
        c.closePath()
    }
    update(map) {
        var grid = map.routes
        this.draw()
        var x = this.position.x
        var y = this.position.y + 4
        let xc = ~~x
        let yc = ~~y
        let r = 0.5
        let v = this.velocity
        // console.log(this.turn)
        //collision detection
        if (grid[yc][xc] == 1) {
            grid[yc][xc] = 0
            score++;
            pelletsEaten++
            soundWaka()
            updateScore();
            checkWin();
        }
        // power pellet
        else if (grid[yc][xc] == 2) {
            grid[yc][xc] = 0
            score += 5
            pelletsEaten++
            soundPower()
            updateScore()
            checkWin()
            startFrightened()
        }
        //movement
        if (this.vertical) {
            if (laskey == 'z') {
                this.velocity.y = -this.speed
            }
            else if (laskey == 's') {
                this.velocity.y = this.speed
            }
            else if (laskey == 'd') {
                this.turn = 1
            }
            else if (laskey == 'q') {
                this.turn = -1
            }

            // this.position.x=xc
            if (Math.abs(y - yc) < 0.2) {// check for turn
                if (this.turn == 1 && grid[yc][xc + 1] >= 0) {// if wanna turn and can turn
                    this.vertical = false //change orientation
                    this.velocity.x = this.speed//stop current orientation speed
                    this.velocity.y = 0
                    this.turn = 0
                    laskey = 'd'
                }
                else if (this.turn == -1 && grid[yc][xc - 1] >= 0) {
                    this.vertical = false
                    this.velocity.x = -this.speed
                    this.velocity.y = 0
                    this.turn = 0
                    laskey = 'q'
                }
            }
            // if going to collide don't move anymore
            if (grid[~~(y + 0.7 + v.y)][xc] < 0 || grid[~~(y + v.y)][xc] < 0) {
                // this.velocity.x=0
                this.velocity.y = 0
                this.position.y = ~~this.position.y
                laskey = ''
            }
            this.position.y += this.velocity.y
        }


        else { //horizental
            if (laskey == 'q') {
                this.velocity.x = -this.speed
            }
            else if (laskey == 'd') {
                this.velocity.x = this.speed
            }
            else if (laskey == 'z') {
                this.turn = -1
            }
            else if (laskey == 's') {
                this.turn = 1
            }

            // this.position.y=yc
            // if going to collide stop

            if (Math.abs(x - xc) < 0.2) {
                if (this.turn == 1 && grid[yc + 1][xc] >= 0) {
                    this.vertical = true
                    this.velocity.y = this.speed
                    this.velocity.x = 0
                    this.turn = 0
                    laskey = 's'
                }
                else if (this.turn == -1 && grid[yc - 1][xc] >= 0) {
                    this.vertical = true
                    this.velocity.y = -this.speed
                    this.velocity.x = 0
                    this.turn = 0
                    laskey = 'z'
                }
            }

            if (grid[yc][~~(x + 0.5 + v.x)] < 0 || grid[yc][~~(x + v.x)] < 0) {//wall collision 
                this.velocity.x = 0
                this.velocity.y = 0
                this.position.x = ~~this.position.x
                laskey = ''
            }
            this.position.x += this.velocity.x
        }
        // remember direction (for drawing + the ghosts later)
        if (this.velocity.x > 0) this.dir = { x: 1, y: 0 }
        if (this.velocity.x < 0) this.dir = { x: -1, y: 0 }
        if (this.velocity.y > 0) this.dir = { x: 0, y: 1 }
        if (this.velocity.y < 0) this.dir = { x: 0, y: -1 }
        if (x < 0) {//tunnels
            this.position.x += 27
        }
        if (x > 27) {//tunnels
            this.position.x -= 27
        }
    }
}





class Ghost {
  constructor({ position, speed ,radius,player,name="blinky",color="red"}) {
    this.position = position;
    this.speed = speed * tz / (10 * fps);
    this.normalSpeed = this.speed // speed changes when frightened
    this.velocity={x:0,y:0}
    this.target=player
    this.radius=radius
    this.color = color;
    this.name = name
    this.path = [];
    this.currentPathIndex = 0;
    this.dir = {x:0,y:0} // where the ghost is going (for the eyes)
    this.frightened = false // blue, after a power pellet
    this.eaten = false // just the eyes going back home
    this.inHouse = false
    this.releaseTime = 0 // frames to wait in the house before leaving
    this.houseTimer = 0
  }
  // A* cant be used in the house (its walls in the grid) so just go to the door
  // x first then straight up, like the arcade
  leaveHouse() {
    this.houseTimer++
    if (this.houseTimer < this.releaseTime) {
      // wait, bounce up and down a bit
      this.position.y = house.doorY + 2 - 4 + Math.sin(this.houseTimer * 0.1) * 0.3
      return
    }
    let exitX = house.doorX
    let exitY = house.doorY - 1 // tile above the door
    if (Math.abs(this.position.x - exitX) > this.speed) {
      if (this.position.x < exitX) {
        this.position.x += this.speed
        this.dir = {x:1,y:0}
      }
      else {
        this.position.x -= this.speed
        this.dir = {x:-1,y:0}
      }
      return
    }
    this.position.x = exitX
    this.position.y -= this.speed
    this.dir = {x:0,y:-1}
    if (this.position.y + 4 <= exitY) {
      this.position.y = exitY - 4
      this.inHouse = false // out !
    }
  }
  // back in the house after being eaten, then it leaves again with leaveHouse
  respawn() {
    this.eaten = false
    this.frightened = false
    this.inHouse = true
    this.houseTimer = 0
    this.releaseTime = 2 * fps
    this.position = {x: house.doorX, y: house.doorY + 2 - 4}
  }
  draw_rect(x,y,color="blue"){
    // Define the size and position of each square
    const squareSize = tz; // Assuming tz is the size of each square
    const squareX = w / 2 + tz * x + tz / 2; // Replace `x` with the actual x-coordinate of the square
    const squareY = tz * y + tz * 4 + tz / 2; // Replace `y` with the actual y-coordinate of the square

    // Set the color for the rectangle
    c.fillStyle = color; // Choose your desired color

    // Draw the rectangle on the square
    c.fillRect(squareX - squareSize / 2, squareY - squareSize / 2, squareSize, squareSize);
  }
  // each ghost picks a different tile to go to, A* does the rest
  getTarget() {
    if (this.eaten) {
      // eyes go back to the tile above the door
      return {x: house.doorX, y: house.doorY - 1}
    }
    if (this.frightened) {
      // scared: wander to a random tile, pick a new one when we get there
      let here = {x:~~(this.position.x),y:~~(this.position.y+4)}
      let t = this.wanderTile
      // (the random tile can be a wall so compare with the floor tile A* really goes to)
      let tt = this.targetTile
      if (t == null || (tt && here.x == tt.x && here.y == tt.y)) {
        t = {x: 1 + ~~(Math.random() * 26), y: 4 + ~~(Math.random() * 28)}
        this.wanderTile = t
      }
      return t
    }
    let pacman = {x:~~(this.target.position.x),y:~~(this.target.position.y+4)}
    if (this.name == "blinky") {
      // blinky just goes for pacman
      return pacman
    }
    if (this.name == "pinky") {
      // pinky goes 4 tiles in front of pacman to cut him off
      let dir = this.target.dir
      return {x: pacman.x + 4 * dir.x, y: pacman.y + 4 * dir.y}
    }
    if (this.name == "inky") {
      // inky: take the tile 2 in front of pacman, then draw a line from blinky to it
      // and double it. so he comes from the other side when blinky is behind pacman
      let dir = this.target.dir
      let two = {x: pacman.x + 2 * dir.x, y: pacman.y + 2 * dir.y}
      let bx = ~~(blinky.position.x)
      let by = ~~(blinky.position.y + 4)
      return {x: two.x + (two.x - bx), y: two.y + (two.y - by)}
    }
    if (this.name == "clyde") {
      // clyde chases pacman when hes far, but when he gets within 8 tiles he runs to his corner
      let dx = pacman.x - ~~(this.position.x)
      let dy = pacman.y - ~~(this.position.y + 4)
      let dist = Math.sqrt(dx*dx + dy*dy)
      this.goingToCorner = dist <= 8 // for the label
      if (dist > 8) return pacman
      else return {x: 0, y: 35} // bottom left corner
    }
    return pacman
  }
  // draw the path found by A* (moved it here, it was inside findPath)
  // debug: dashed line from the ghost to the tile its going for + a box around that tile
  drawTarget() {
    let t = this.targetTile
    let gx = w / 2 + tz * this.position.x + tz / 2
    let gy = tz * this.position.y + tz * 4 + tz / 2
    let tx = w / 2 + tz * t.x + tz / 2
    let ty = tz * t.y + tz / 2
    c.strokeStyle = this.color
    c.lineWidth = 1.5
    c.setLineDash([4, 4])
    c.beginPath()
    c.moveTo(gx, gy)
    c.lineTo(tx, ty)
    c.stroke()
    c.setLineDash([])
    // the corners of the box (like a camera focus thing)
    let s = tz / 2 + 3 // half size
    let l = 6 // length of each corner line
    c.beginPath()
    // top left
    c.moveTo(tx - s, ty - s + l); c.lineTo(tx - s, ty - s); c.lineTo(tx - s + l, ty - s)
    // top right
    c.moveTo(tx + s - l, ty - s); c.lineTo(tx + s, ty - s); c.lineTo(tx + s, ty - s + l)
    // bottom right
    c.moveTo(tx + s, ty + s - l); c.lineTo(tx + s, ty + s); c.lineTo(tx + s - l, ty + s)
    // bottom left
    c.moveTo(tx - s + l, ty + s); c.lineTo(tx - s, ty + s); c.lineTo(tx - s, ty + s - l)
    c.stroke()
  }
  // extra debug stuff to see how each ghost picks its target
  drawHelpers() {
    let pacman = {x:~~(this.target.position.x),y:~~(this.target.position.y+4)}
    let dir = this.target.dir
    c.strokeStyle = this.color
    c.fillStyle = this.color
    c.lineWidth = 1
    c.font = "bold 12px monospace"
    c.textAlign = "center"
    c.textBaseline = "middle"
    if (this.name == "pinky") {
      // numbered boxes on the 4 tiles in front of pacman
      c.setLineDash([2, 2])
      for (let i = 1; i <= 4; i++) {
        let bx = w / 2 + tz * (pacman.x + i * dir.x)
        let by = tz * (pacman.y + i * dir.y)
        c.strokeRect(bx + 2, by + 2, tz - 4, tz - 4)
        c.fillText(i, bx + tz / 2, by + tz / 2 + 1)
      }
      c.setLineDash([])
    }
    if (this.name == "inky") {
      // line from blinky through the tile 2 in front of pacman (inky's target is at the end)
      let two = {x: pacman.x + 2 * dir.x, y: pacman.y + 2 * dir.y}
      let twoX = w / 2 + tz * two.x + tz / 2
      let twoY = tz * two.y + tz / 2
      let bx = w / 2 + tz * blinky.position.x + tz / 2
      let by = tz * blinky.position.y + tz * 4 + tz / 2
      c.strokeStyle = "red"
      c.setLineDash([2, 4])
      c.beginPath()
      c.moveTo(bx, by)
      c.lineTo(twoX, twoY)
      c.stroke()
      c.setLineDash([])
      c.strokeStyle = this.color
      c.strokeRect(twoX - tz / 2 + 3, twoY - tz / 2 + 3, tz - 6, tz - 6)
    }
    if (this.name == "clyde") {
      // the 8 tiles circle, if pacman is inside it clyde goes back to his corner
      let cx = w / 2 + tz * this.position.x + tz / 2
      let cy = tz * this.position.y + tz * 4 + tz / 2
      c.setLineDash([2, 5])
      c.beginPath()
      c.arc(cx, cy, 8 * tz, 0, Math.PI * 2)
      c.stroke()
      c.setLineDash([])
    }
    // name tag above the ghost
    let lx = w / 2 + tz * this.position.x + tz / 2
    let ly = tz * this.position.y + tz * 4 - tz * 0.6
    let label = this.name.toUpperCase()
    if (this.name == "pinky") label = "4 AHEAD"
    if (this.name == "inky") label = "BOTH SIDES"
    if (this.name == "clyde" && this.goingToCorner) label = "CORNER"
    let tw = c.measureText(label).width + 8
    c.fillStyle = "rgba(0,0,0,0.7)"
    c.fillRect(lx - tw / 2, ly - 9, tw, 16)
    c.strokeStyle = this.color
    c.strokeRect(lx - tw / 2, ly - 9, tw, 16)
    c.fillStyle = this.color
    c.fillText(label, lx, ly)
    c.textAlign = "start" // put it back
    c.textBaseline = "alphabetic"
  }
  // with 4 ghosts the blue squares covered everything so now its a thin line in the ghost color
  drawPath() {
    if (this.path.length == 0) return
    c.strokeStyle = this.color
    c.globalAlpha = 0.5
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(w / 2 + tz * this.position.x + tz / 2, tz * this.position.y + tz * 4 + tz / 2)
    let last = null
    for (let i = 0; i < this.path.length; i++) {
      let p = this.path[i]
      let px = w / 2 + tz * p.x + tz / 2
      let py = tz * p.y + tz / 2
      // path goes through the tunnel -> dont draw a line across the whole map
      if (last != null && Math.abs(p.x - last.x) > 1) c.moveTo(px, py)
      else c.lineTo(px, py)
      last = p
    }
    c.stroke()
    c.globalAlpha = 1
    // for (let i = 0; i < this.path.length; i++) {
    //   let p = this.path[i]
    //   if (i == 0) this.draw_rect(p.x, p.y - 4, "red") // next step
    //   else this.draw_rect(p.x, p.y - 4)
    // }
  }
  draw() {
    let { x, y } = this.position;
    let ghostPos = { x: w / 2 + tz * x + tz / 2, y: tz * y + tz * 4 + tz / 2 };
    let r = this.radius
    let gx = ghostPos.x
    let gy = ghostPos.y
    // body: half circle on top + zigzag at the bottom
    // (an eaten ghost is just the eyes)
    if (!this.eaten) {
      c.beginPath();
      c.arc(gx, gy - r * 0.2, r, Math.PI, 0);
      c.lineTo(gx + r, gy + r);
      let step = (2 * r) / 6
      for (let i = 1; i <= 6; i++) {
        if (i % 2 == 1) c.lineTo(gx + r - step * i, gy + r * 0.6)
        else c.lineTo(gx + r - step * i, gy + r)
      }
      c.closePath();
      c.fillStyle = this.color;
      if (this.frightened) {
        // blue, flashes white for the last 2 seconds
        c.fillStyle = "#2121de"
        if (frightTime < 2 * fps && Math.floor(frightTime / 10) % 2 == 0) c.fillStyle = "white"
      }
      c.fill();
    }
    // eyes
    c.fillStyle = "white"
    c.beginPath()
    c.arc(gx - r * 0.35, gy - r * 0.3, r * 0.3, 0, Math.PI * 2)
    c.arc(gx + r * 0.35, gy - r * 0.3, r * 0.3, 0, Math.PI * 2)
    c.fill()
    // pupils look where the ghost goes
    c.fillStyle = "blue"
    c.beginPath()
    c.arc(gx - r * 0.35 + this.dir.x * r * 0.12, gy - r * 0.3 + this.dir.y * r * 0.12, r * 0.15, 0, Math.PI * 2)
    c.arc(gx + r * 0.35 + this.dir.x * r * 0.12, gy - r * 0.3 + this.dir.y * r * 0.12, r * 0.15, 0, Math.PI * 2)
    c.fill()
  }

  findPath(grid, start, target) {
    // Helper function to calculate the heuristic (Manhattan distance)
    function calculateHeuristic(node, target) {
      const dx = Math.abs(node.x - target.x);
      const dy = Math.abs(node.y - target.y);
      // Consider tunnel teleportation in heuristic
      const tunnelDx = Math.min(dx, 28 - dx);
      return tunnelDx + dy;
    }
  
    // Helper function to check if a node is in the open list
    // (was checking the PriorityQueue object itself so it was always false..)
    function isInOpenList(node, openSet) {
      return openSet.hasOwnProperty(`${node.x},${node.y}`);
    }
  
    // Helper function to check if a node is in the closed list
    function isInClosedList(node, closedList) {
      return closedList.hasOwnProperty(`${node.x},${node.y}`);
    }
  
    // Create a priority queue to store nodes
    const openList = new PriorityQueue();
    const closedList = {};
    const openSet = {}; // same nodes as openList but easier to check
    // Add the start node to the open list
    openList.enqueue(start, 0);
    openSet[`${start.x},${start.y}`] = true;
  
    // Create an object to store the path cost from the start node to each node
    const gScore = {};
    gScore[`${start.x},${start.y}`] = 0;
  
    // Create an object to store the estimated total cost for each node
    const fScore = {};
    fScore[`${start.x},${start.y}`] = calculateHeuristic(start, target);
  
    // Create an object to store the previous node in the optimal path
    const cameFrom = {};
  
    while (!openList.isEmpty()) {
      // Get the node with the lowest fScore from the open list
      const current = openList.dequeue();
      delete openSet[`${current.x},${current.y}`];

      // Check if the current node is the target node
      if (current.x === target.x && current.y === target.y) {
        // Reconstruct the path from the start node to the target node
        const path = [];
        let currentNode = current;
        while (cameFrom.hasOwnProperty(`${currentNode.x},${currentNode.y}`)) {
          path.unshift(currentNode);
          currentNode = cameFrom[`${currentNode.x},${currentNode.y}`];
        }
        return path;
      }
  
      // Get the neighbors of the current node
      const neighbors = [
        { x: current.x - 1, y: current.y }, // Left
        { x: current.x + 1, y: current.y }, // Right
        { x: current.x, y: current.y - 1 }, // Up
        { x: current.x, y: current.y + 1 }, // Down
      ];
  
      for (const neighbor of neighbors) {
        // Handle tunnel teleportation
        if (neighbor.x < 0) neighbor.x = 27;
        else if (neighbor.x > 27) neighbor.x = 0;
        
        // Skip if the neighbor is not a valid grid position or is a wall (-1)
        if(
          neighbor.y < 0 ||
          neighbor.y >= grid.length ||
          grid[neighbor.y][neighbor.x] === -1
        ) {
          continue;
        }
  
        // Calculate the tentative gScore for the neighbor
        const tentativeGScore = gScore[`${current.x},${current.y}`] + 1;
  
        // Check if the neighbor is already in the closed list and has a lower gScore
        if (
          isInClosedList(neighbor, closedList) &&
          tentativeGScore >= gScore[`${neighbor.x},${neighbor.y}`]
        ) {
          continue;
        }
  
        // Check if the neighbor is not in the open list or has a lower gScore
        if (
          !isInOpenList(neighbor, openSet) ||
          tentativeGScore < gScore[`${neighbor.x},${neighbor.y}`]
        ) {
          // Update the gScore and fScore for the neighbor
          gScore[`${neighbor.x},${neighbor.y}`] = tentativeGScore;
          fScore[`${neighbor.x},${neighbor.y}`] =
            tentativeGScore + calculateHeuristic(neighbor, target);
  
          // Set the previous node for the neighbor
          cameFrom[`${neighbor.x},${neighbor.y}`] = current;
  
          // Add the neighbor to the open list
          openList.enqueue(neighbor, fScore[`${neighbor.x},${neighbor.y}`]);
          openSet[`${neighbor.x},${neighbor.y}`] = true;
        }
      }
  
      // Add the current node to the closed list
      closedList[`${current.x},${current.y}`] = true;
    }
  
    // No path found
    return [];
  }

  update(map) {
    // slower when frightened
    if (this.frightened) this.speed = this.normalSpeed * 0.6
    else if (this.eaten) this.speed = this.normalSpeed * 2 // eyes are fast
    else this.speed = this.normalSpeed
    if (this.inHouse) {
      this.leaveHouse()
      this.draw()
      return
    }
    // tunnel (was < 1 and > 27 before, it skipped the edge tiles)
    if (this.position.x < 0) this.position.x = 27;
    else if (this.position.x > 27) this.position.x = 0;
    var grid = map.routes;
    var x = this.position.x;
    var y = this.position.y + 4; // no need for 4 ?
    
    let xc= ~~x
    let yc= ~~y
    this.targetTile = closestFloorTile(grid, this.getTarget())
    // eyes made it home
    if (this.eaten && xc == this.targetTile.x && yc == this.targetTile.y) {
      this.respawn()
      this.draw()
      return
    }
    
    let path = this.findPath(grid, {x:xc,y:yc}, this.targetTile);
    this.path = path
    if (keys.p.pressed) {
      this.drawPath()
      this.drawTarget()
      this.drawHelpers()
    }

    // caught pacman ? (before it was "no path = caught" but that breaks if the target isnt pacman)
    let dx = this.position.x - this.target.position.x
    let dy = this.position.y - this.target.position.y
    if (!this.eaten && Math.sqrt(dx*dx + dy*dy) < 0.8) {
      if (this.frightened) {
        // pacman eats the ghost instead
        eatGhost(this)
      }
      else {
        gameover=true
        this.draw()
        return gameover
      }
    }

    let next=path[0]

    if (!next){
      // already on the target tile but maybe not in the middle of it
      // (ghost was stopping next to pacman without catching him), so go to the middle
      if (xc == this.targetTile.x && yc == this.targetTile.y) next = this.targetTile
      else {
        // no path at all, dont move
        this.draw()
        return
      }
    }
    
    // the eyes are fast, a step bigger than 0.1 would make them shake and get stuck
    let tol = Math.max(0.1, this.speed)

    if (next.y>y && ~~next.y!=~~y) {
      this.position.y+=this.speed
      this.dir = {x:0,y:1}
    }
    if (next.y<y && Math.abs(next.y - y)>tol ) {
      this.position.y-=this.speed
      this.dir = {x:0,y:-1}
    }
    // when the next tile is on the other side of the tunnel (0 <-> 27) it is actually
    // right next to us, before the ghost went the wrong way and got stuck shaking at the edge
    let nx = next.x
    if (next.x - xc > 1) nx = xc - 1
    if (next.x - xc < -1) nx = xc + 1

    if (nx>x && ~~nx!=~~x) {
      this.position.x+=this.speed
      this.dir = {x:1,y:0}
    }
    if (nx<x && Math.abs(nx - x)>tol) {
      this.position.x-=this.speed
      this.dir = {x:-1,y:0}
    }
    // if (keys.p.pressed) this.draw_rect(currentNode.x,currentNode.y-4)
    this.draw();
  }
}


function init_map() {
    var map
    map = mapgen()
    tilesize = map.tileSize
    // map.getpathtiles()
    // w = 28 * tilesize * 2
    w = 0 // w/2 was used everywhere to move the map to the middle, now resize() does it with a translate
    h = 36 * tilesize
    // canvas.width = w
    // canvas.height = h
    totalPellets = 0;
    for (let row of map.routes) {
        for (let cell of row) {
            if (cell === 1 || cell === 2) {
                totalPellets++;
            }
        }
    }
    return map;
}

// function to draw the map on screen
function draw_map(map, context) {
    map.drawmap(context, w / 2, 0)
    map.draw_pelets(context, w / 2, 0)
    if (show_grid) map.draw_grid(context, w / 2, 0);
    // pink door of the ghost house
    if (house != null) {
        context.fillStyle = "#ffb8ff"
        context.fillRect(house.doorX * tz, house.doorY * tz + tz * 0.4, 2 * tz, tz * 0.25)
    }
}
// fit the whole map (28x36 tiles) in the window and keep the aspect ratio
function resize() {
    let dpr = window.devicePixelRatio || 1 // so it isnt blurry on phones
    // innerWidth was wrong on phones (the canvas itself made the page bigger), clientWidth works
    let sw = document.documentElement.clientWidth
    let sh = document.documentElement.clientHeight
    canvas.width = sw * dpr
    canvas.height = sh * dpr
    canvas.style.width = sw + "px"
    canvas.style.height = sh + "px"
    let mapW = 28 * tileSize
    let mapH = 36 * tileSize
    scale = Math.min(sw / mapW, sh / mapH) * dpr
    offsetX = (canvas.width - mapW * scale) / 2
    offsetY = (canvas.height - mapH * scale) / 2
}
window.addEventListener('resize', resize)

var map
var tz = tileSize
var player, blinky, pinky, inky, clyde
var gameState = "menu" // menu, playing, paused, over, win

// the ghost house door is the "-" tiles, returns the left door tile
var house = null
function findHouse(map) {
    for (let y = 0; y < map.numRows; y++) {
        for (let x = 0; x < map.numCols; x++) {
            if (map.getTile(x, y) == '-') return { doorX: x, doorY: y }
        }
    }
    return null
}

// makes a new maze and puts everyone back (also used to restart)
function newGame() {
map = init_map();
score = 0
pelletsEaten = 0
frightTime = 0
gameover = false
laskey = ''
updateScore()
var coords = { x: 13, y: 22 } //init positon 11 , 22
// //offset: x=x+1 y=y+4
player = new Player({
    position: coords, speed: 3, radius: map.tileSize * 0.7
})
house = findHouse(map)
let hx = house.doorX
let hy = house.doorY + 2 // middle row inside the house
// blinky starts just outside the door, the others inside (y-4 because of the offset)
blinky = new Ghost({
    position: {x:hx,y:house.doorY-1-4}, speed: 2, radius: map.tileSize * 0.7, player, name: "blinky", color: "red"
})
pinky = new Ghost({
    position: {x:hx,y:hy-4}, speed: 2, radius: map.tileSize * 0.7, player, name: "pinky", color: "#ffb8ff"
})
inky = new Ghost({
    position: {x:hx-2,y:hy-4}, speed: 2, radius: map.tileSize * 0.7, player, name: "inky", color: "#00ffff"
})
clyde = new Ghost({
    position: {x:hx+2,y:hy-4}, speed: 2, radius: map.tileSize * 0.7, player, name: "clyde", color: "#ffb852"
})
// pinky leaves right away, inky after 3s, clyde after 6s
pinky.inHouse = true
inky.inHouse = true
inky.releaseTime = 3 * fps
clyde.inHouse = true
clyde.releaseTime = 6 * fps
// let pinkyStart = closestFloorTile(map.routes, {x:26, y:4}) // top right
// let inkyStart = closestFloorTile(map.routes, {x:26, y:32}) // bottom right
// let clydeStart = closestFloorTile(map.routes, {x:1, y:32}) // bottom left
}
newGame()

// box in the middle of the map with some text
function drawMessage(title, sub, color) {
    let cx = 14 * tz
    let cy = 17.5 * tz
    c.fillStyle = "rgba(0,0,0,0.8)"
    c.fillRect(cx - 200, cy - 60, 400, 120)
    c.strokeStyle = color
    c.lineWidth = 3
    c.strokeRect(cx - 200, cy - 60, 400, 120)
    c.textAlign = "center"
    c.fillStyle = color
    c.font = "30px " + FONT
    c.fillText(title, cx, cy)
    c.fillStyle = "white"
    c.font = "12px " + FONT
    c.fillText(sub, cx, cy + 35)
    c.textAlign = "start"
}
function animate() {
    setTimeout(() => {
        requestAnimationFrame(animate);
    }, 1000 / fps);
    // requestAnimationFrame(animate);
    // clear the canvas at each frame
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
    c.setTransform(scale, 0, 0, scale, offsetX, offsetY)
    
    if (gameState == "menu") {
        drawMenu()
        return
    }
    // draw the map and update the player
    draw_map(map, c)
    if (gameState == "playing") {
        updateFrightened()
        player.update(map)
        blinky.update(map)
        pinky.update(map)
        inky.update(map)
        clyde.update(map)
        if (gameover && gameState == "playing") {
            gameState = "over"
            soundDeath()
        }
    }
    else {
        // not moving, just draw them
        player.draw()
        blinky.draw()
        pinky.draw()
        inky.draw()
        clyde.draw()
    }
    drawPopup()
    drawHud()
    if (gameState == "paused") drawMessage("PAUSED", "press escape", "white")
    if (gameState == "over") drawMessage("GAME OVER", "score: " + score + " - press enter", "red")
    // (enter goes back to the menu)
    if (gameState == "win") drawMessage("YOU WIN!", "score: " + score + " - press enter", "yellow")
}

// swipe on phones
var touchStart = null
window.addEventListener('touchstart', function (e) {
    startAudio()
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }
})
window.addEventListener('touchend', function (e) {
    startAudio()
    if (touchStart == null) return
    let dx = e.changedTouches[0].clientX - touchStart.x
    let dy = e.changedTouches[0].clientY - touchStart.y
    let tap = { x: touchStart.x, y: touchStart.y }
    touchStart = null
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
        // just a tap, used for the menu
        let dpr = window.devicePixelRatio || 1
        let mx = (tap.x * dpr - offsetX) / scale
        let my = (tap.y * dpr - offsetY) / scale
        if (gameState == "menu") menuTap(mx, my)
        else if (gameState == "over" || gameState == "win") {
            gameState = "menu"
            menuTimer = 0
        }
        return
    }
    if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) laskey = 'd'
        else laskey = 'q'
    }
    else {
        if (dy > 0) laskey = 's'
        else laskey = 'z'
    }
})

resize()
animate()




window.addEventListener('keydown', ({ key }) => {
    startAudio() // sound needs a key press first
    //code
    // console.log(key)
    if (gameState == "menu") {
        menuKey(key)
        return
    }
    switch (key) {
        case 'Escape':
            if (gameState == "playing") gameState = "paused"
            else if (gameState == "paused") gameState = "playing"
            break //forgot this, pause was making pacman go up
        case 'Enter':
            if (gameState == "over" || gameState == "win") {
                gameState = "menu" // back to the menu like the arcade
                menuTimer = 0
            }
            break
        case 'ArrowUp': // arrows do the same as zqsd
        case 'z':
            keys.z.pressed = true
            keys.s.pressed = false
            laskey = "z"
            break
        case 'ArrowLeft':
        case 'q':
            keys.q.pressed = true
            keys.d.pressed = false
            laskey = 'q'
            break
        case 'ArrowDown':
        case 's':
            keys.s.pressed = true
            keys.z.pressed = false
            laskey = 's'
            break
        case 'ArrowRight':
        case 'd':
            keys.d.pressed = true
            keys.q.pressed = false
            laskey = 'd'
            break
        case 'x':
            map.wallFillColor = randomColor();
            map.wallStrokeColor = rgbString(hslToRgb(Math.random(), Math.random(), Math.random() * 0.4 + 0.6));
            break
        case 'g':
            show_grid = !show_grid
            break
        case "p":
            keys.p.pressed=!keys.p.pressed
            break
    }
}
)


//todo: 
//pacman clip to rectangles -done
//ghost direction change and new path (shouldn't be able to 180 turn)