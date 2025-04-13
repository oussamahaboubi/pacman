// sounds with the web audio api, just beeps so no audio files needed
// browsers only allow sound after the user pressed something so the
// audio context is made on the first key / tap (see startAudio)

var audioCtx = null
var soundOn = localStorage.getItem("pacman_sound") != "off" // saved in the menu

function startAudio() {
    if (audioCtx == null) {
        let AC = window.AudioContext || window.webkitAudioContext
        if (AC == undefined) return // no web audio, no sound
        audioCtx = new AC()
    }
    if (audioCtx.state == "suspended") audioCtx.resume()
}

// one beep: goes from freq to endFreq in "length" seconds, delay = wait before it starts
function beep(freq, endFreq, length, type, delay) {
    if (!soundOn || audioCtx == null) return
    let start = audioCtx.currentTime + (delay || 0)
    let osc = audioCtx.createOscillator()
    let gain = audioCtx.createGain()
    osc.type = type || "square"
    osc.frequency.setValueAtTime(freq, start)
    osc.frequency.linearRampToValueAtTime(endFreq, start + length)
    gain.gain.setValueAtTime(0.06, start)
    gain.gain.linearRampToValueAtTime(0, start + length)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start(start)
    osc.stop(start + length)
}

// waka: two tones that alternate every pellet
var wakaFlip = false
function soundWaka() {
    wakaFlip = !wakaFlip
    if (wakaFlip) beep(260, 420, 0.07)
    else beep(420, 260, 0.07)
}

// power pellet: goes up
function soundPower() {
    beep(150, 700, 0.25, "sawtooth")
    beep(300, 900, 0.25, "sawtooth", 0.25)
}

// eating a ghost: quick high sweep
function soundEatGhost() {
    beep(200, 1200, 0.2, "square")
    beep(1200, 400, 0.1, "square", 0.2)
}

// death: goes down a few times
function soundDeath() {
    for (let i = 0; i < 5; i++) {
        beep(700 - i * 100, 500 - i * 100, 0.15, "triangle", i * 0.16)
    }
}
