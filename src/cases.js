// The fifteen Cutebot cases from the ELECFREAKS wiki, as MakeCode JavaScript,
// plus a few extras. Each preset also says which world suits it.

const CASES = [
  {
    id: 'case01', n: 1, title: 'Move forward or reverse at full speed', world: 'floor', spawn: 'arena',
    uses: ['Button A', 'Button B', 'Motors'], keys: 'A and B keys, or gamepad A / B.',
    blurb: 'Press A to go straight at full speed, B to reverse at full speed. Note the "full speed" blocks actually drive the motors at 80 %.',
    code: `input.onButtonPressed(Button.A, function () {
    cuteBot.forward()
})
input.onButtonPressed(Button.B, function () {
    cuteBot.backforward()
})
basic.showIcon(IconNames.Heart)
`,
  },
  {
    id: 'case02', n: 2, title: 'Speed up gradually', world: 'floor', spawn: 'arena',
    uses: ['Motors'], keys: 'None. Watch the nose: a sudden full-speed start lifts the universal wheel, a gradual one does not.',
    blurb: 'Ramps both wheels from 0 to 100 % one step per loop, then starts again from 0.',
    code: `let Speed = 0
basic.showIcon(IconNames.Heart)
Speed = 0
basic.forever(function () {
    if (Speed == 100) {
        Speed = 0
    }
    cuteBot.motors(Speed, Speed)
    Speed += 1
})
`,
  },
  {
    id: 'case03', n: 3, title: 'Dance in a figure-of-eight', world: 'floor', spawn: 'arena',
    uses: ['Motors'], keys: 'None.',
    blurb: 'Six timed moves: straight, a right-hand arc, straight, straight, a left-hand arc, straight. Differential speeds steer the three-wheeled car.',
    code: `basic.showIcon(IconNames.Heart)
basic.forever(function () {
    cuteBot.forward()
    basic.pause(200)
    cuteBot.motors(100, 40)
    basic.pause(1000)
    cuteBot.forward()
    basic.pause(200)
    cuteBot.forward()
    basic.pause(200)
    cuteBot.motors(40, 100)
    basic.pause(1000)
    cuteBot.forward()
    basic.pause(200)
})
`,
  },
  {
    id: 'case04', n: 4, title: 'Run at random', world: 'floor', spawn: 'arena',
    uses: ['Motors'], keys: 'None.',
    blurb: 'Every second both wheels get a random speed between -100 and 100.',
    code: `let left_speed = 0
let right_speed = 0
basic.showIcon(IconNames.Heart)
basic.forever(function () {
    left_speed = randint(-100, 100)
    right_speed = randint(-100, 100)
    cuteBot.motors(left_speed, right_speed)
    basic.pause(1000)
})
`,
  },
  {
    id: 'case05', n: 5, title: 'Automatic headlights', world: 'floor', spawn: 'tunnel', night: false,
    uses: ['Light sensor', 'Headlights', 'Motors'], keys: 'None. The bot drives through the cardboard tunnel; drag the tunnel to move it. T toggles night in the room.',
    blurb: 'Drives straight and switches both RGB headlights to white whenever the micro:bit light level drops below 10.',
    code: `cuteBot.forward()
basic.forever(function () {
    if (input.lightLevel() < 10) {
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_R, 255, 255, 255)
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_L, 255, 255, 255)
    } else {
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_R, 0, 0, 0)
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_L, 0, 0, 0)
    }
})
`,
  },
  {
    id: 'case06', n: 6, title: 'Steering and clearance lamps', world: 'floor', spawn: 'arena',
    uses: ['Button A', 'Button B', 'Headlights', 'Rainbow LEDs'], keys: 'A flashes the right side five times, B the left side.',
    blurb: 'Uses the neopixel extension for the two rainbow LEDs on P15 (index 0 = right, 1 = left) together with the RGB headlights.',
    code: `let strip = neopixel.create(DigitalPin.P15, 2, NeoPixelMode.RGB)
let right = strip.range(0, 1)
let left = strip.range(1, 1)
input.onButtonPressed(Button.A, function () {
    for (let index = 0; index < 5; index++) {
        right.showColor(neopixel.colors(NeoPixelColors.Yellow))
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_L, 255, 255, 0)
        basic.pause(500)
        right.showColor(neopixel.colors(NeoPixelColors.Black))
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_L, 0, 0, 0)
        basic.pause(500)
    }
})
input.onButtonPressed(Button.B, function () {
    for (let index = 0; index < 5; index++) {
        left.showColor(neopixel.colors(NeoPixelColors.Yellow))
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_R, 255, 255, 0)
        basic.pause(500)
        left.showColor(neopixel.colors(NeoPixelColors.Black))
        cuteBot.singleheadlights(cuteBot.RGBLights.RGB_R, 0, 0, 0)
        basic.pause(500)
    }
})
`,
  },
  {
    id: 'case07', n: 7, title: 'Fall-arrest Cutebot', world: 'desk', spawn: 'edge',
    uses: ['Line probes', 'Motors'], keys: 'None. Drag the bot anywhere on the desk and see it back away from the edges.',
    blurb: 'When both line probes see nothing (the table edge, which reads as black) the car reverses, spins a random amount and waits before creeping forward again.',
    code: `basic.showIcon(IconNames.Heart)
basic.forever(function () {
    if (!(cuteBot.tracking(cuteBot.TrackingState.L_R_line))) {
        cuteBot.motors(20, 20)
    } else {
        cuteBot.motors(-50, -50)
        basic.pause(300)
        cuteBot.motors(0, randint(50, 100))
        basic.pause(100)
        cuteBot.motors(0, 0)
        basic.pause(1000)
    }
})
`,
  },
  {
    id: 'case08', n: 8, title: 'Run along the black line', world: 'desk', spawn: 'track',
    uses: ['Line probes', 'Motors'], keys: 'None. Drag the bot onto the line to restart anywhere.',
    blurb: 'Classic two-probe line follower: both on the line, go straight; one off, pivot back towards the line.',
    code: `basic.showIcon(IconNames.Heart)
basic.forever(function () {
    if (cuteBot.tracking(cuteBot.TrackingState.L_unline_R_line)) {
        cuteBot.motors(50, 0)
    }
    if (cuteBot.tracking(cuteBot.TrackingState.L_line_R_unline)) {
        cuteBot.motors(0, 50)
    }
    if (cuteBot.tracking(cuteBot.TrackingState.L_R_line)) {
        cuteBot.motors(50, 50)
    }
})
`,
  },
  {
    id: 'case09', n: 9, title: 'Autonomous obstacle avoidance', world: 'floor', spawn: 'arena',
    uses: ['Sonar', 'Motors'], keys: 'None. Drag boxes into its path.',
    blurb: 'Drives at full speed; when the HC-SR04 sees something between 2 and 20 cm it pivots right for a random 100 to 200 ms. The sonar reports 0 when nothing echoes, hence the "> 2" test.',
    code: `let sonar = 0
cuteBot.forward()
basic.forever(function () {
    sonar = cuteBot.ultrasonic(cuteBot.SonarUnit.Centimeters)
    if (sonar < 20 && sonar > 2) {
        cuteBot.motors(0, -50)
        basic.pause(randint(100, 200))
    } else {
        cuteBot.forward()
    }
})
`,
  },
  {
    id: 'case10', n: 10, title: 'Car following at a fixed distance', world: 'floor', spawn: 'follow', place: { hand: { x: 0, z: -0.45 } },
    uses: ['Sonar', 'Motors'], keys: 'Drag the hand (the flat pink block) in front of the bot, or any box.',
    blurb: 'Keeps 5 to 10 cm from whatever is in front: closer than 5 cm it backs off, further than 10 cm it catches up.',
    code: `let sonar = 0
cuteBot.motors(0, 0)
basic.forever(function () {
    sonar = cuteBot.ultrasonic(cuteBot.SonarUnit.Centimeters)
    if (sonar > 5 && sonar < 10) {
        cuteBot.motors(0, 0)
    } else if (sonar < 5) {
        cuteBot.motors(-30, -30)
    } else {
        cuteBot.motors(30, 30)
    }
})
`,
  },
  {
    id: 'case11', n: 11, title: 'micro:bit remote control', world: 'floor', spawn: 'arena', remoteName: 'Remote micro:bit',
    uses: ['Radio', 'Button A', 'Button B', 'Motors'], keys: 'On the remote: A turns left, B turns right, N (A+B) goes straight. Gamepad A / B / X.',
    blurb: 'Two programs. The remote sends 1, 2 or 3 over radio group 1; the Cutebot turns left, right or drives straight.',
    code: `radio.onReceivedNumber(function (receivedNumber) {
    if (receivedNumber == 1) {
        cuteBot.turnleft()
    }
    if (receivedNumber == 2) {
        cuteBot.turnright()
    }
    if (receivedNumber == 3) {
        cuteBot.forward()
    }
})
basic.showIcon(IconNames.Heart)
radio.setGroup(1)
`,
    remote: `input.onButtonPressed(Button.A, function () {
    radio.sendNumber(1)
})
input.onButtonPressed(Button.AB, function () {
    radio.sendNumber(3)
})
input.onButtonPressed(Button.B, function () {
    radio.sendNumber(2)
})
radio.setGroup(1)
`,
  },
  {
    id: 'case12', n: 12, title: 'Remote control with the micro:bit accelerometer', world: 'floor', spawn: 'arena', remoteName: 'Remote micro:bit',
    uses: ['Radio', 'Accelerometer', 'Motors'], keys: 'Tilt the remote with the arrow keys or the gamepad left stick.',
    blurb: 'The remote streams its X and Y acceleration divided by 10 (roughly -100 to 100). The Cutebot mixes them: left = y + x, right = y - x.',
    code: `let xValue = 0
let yValue = 0
radio.onReceivedValue(function (name, value) {
    if (name == "x") {
        xValue = value
    }
    if (name == "y") {
        yValue = value
    }
})
radio.setGroup(1)
basic.forever(function () {
    cuteBot.motors(yValue + xValue, yValue - xValue)
})
`,
    remote: `radio.setGroup(1)
basic.forever(function () {
    radio.sendValue("x", Math.idiv(input.acceleration(Dimension.X), 10))
    radio.sendValue("y", Math.idiv(input.acceleration(Dimension.Y), 10))
})
`,
  },
  {
    id: 'case13', n: 13, title: 'Remote control with Joystick:bit', world: 'floor', spawn: 'arena', remoteName: 'Joystick:bit remote',
    uses: ['Radio', 'Joystick:bit', 'Motors'], keys: 'Arrow keys or the gamepad left stick move the rocker.',
    blurb: 'The Joystick:bit V2 rocker gives 0 to 1023 on each axis (512 at rest); the remote maps that to -100 to 100 and radios it to the car.',
    code: `let xValue = 0
let yValue = 0
radio.onReceivedValue(function (name, value) {
    if (name == "x") {
        xValue = value
    }
    if (name == "y") {
        yValue = value
    }
})
radio.setGroup(1)
basic.forever(function () {
    cuteBot.motors(yValue + xValue, yValue - xValue)
})
`,
    remote: `joystickbit.initJoystickBit()
radio.setGroup(1)
basic.forever(function () {
    radio.sendValue("x", Math.map(joystickbit.getRockerValue(joystickbit.rockerType.X), 0, 1023, -100, 100))
    radio.sendValue("y", Math.map(joystickbit.getRockerValue(joystickbit.rockerType.Y), 0, 1023, -100, 100))
})
`,
  },
  {
    id: 'case14', n: 14, title: 'IR remote control car', world: 'floor', spawn: 'arena',
    uses: ['IR receiver', 'Motors'], keys: 'Arrow keys are the remote\'s Up / Down / Left / Right, Enter is OK. Gamepad d-pad and Y.',
    blurb: 'The IR receiver on P16 decodes the ELECFREAKS remote. Up drives, Down reverses, Left / Right turn, OK stops.',
    code: `cuteBot.IR_callback(function (message) {
    if (cuteBot.IR_Button(cuteBot.IRButtons.Up)) {
        cuteBot.forward()
    }
    if (cuteBot.IR_Button(cuteBot.IRButtons.Down)) {
        cuteBot.backforward()
    }
    if (cuteBot.IR_Button(cuteBot.IRButtons.Left)) {
        cuteBot.turnleft()
    }
    if (cuteBot.IR_Button(cuteBot.IRButtons.Right)) {
        cuteBot.turnright()
    }
    if (cuteBot.IR_Button(cuteBot.IRButtons.OK)) {
        cuteBot.stopcar()
    }
})
basic.showIcon(IconNames.Heart)
`,
  },
  {
    id: 'case15', n: 15, title: 'Seeking the light', world: 'floor', spawn: 'lamp', night: true,
    uses: ['Light sensor', 'Motors'], keys: 'Drag the lamp around; L switches it off and on; T toggles night.',
    blurb: 'In a dark room the car spins left until the micro:bit sees more than 50 light, then drives straight towards the lamp.',
    code: `basic.forever(function () {
    if (input.lightLevel() < 50) {
        cuteBot.turnleft()
    } else {
        cuteBot.forward()
    }
})
`,
  },
];

const EXTRAS = [
  {
    id: 'drive', n: 0, title: 'Free drive (keyboard / gamepad)', world: 'floor', spawn: 'arena', manual: true,
    uses: ['Motors'], keys: 'Arrow keys or the gamepad left stick drive the wheels directly. Press G to toggle this at any time.',
    blurb: 'No program: your keys go straight to the motors, mixed the same way as case 12 (left = y + x, right = y - x). Handy for exploring a world.',
    code: `// Free drive has no program. Use the keys or the gamepad.
// Press G to switch manual driving on or off while any program runs.
basic.showIcon(IconNames.Happy)
`,
  },
  {
    id: 'square', n: 0, title: 'Drive in a square (case 03 exploration)', world: 'floor', spawn: 'arena',
    uses: ['Motors'], keys: 'None.',
    blurb: 'Four straight legs with pivot turns between them. Tune the turn time until your real bot makes a clean 90 degrees.',
    code: `basic.showIcon(IconNames.Square)
basic.forever(function () {
    for (let i = 0; i < 4; i++) {
        cuteBot.motors(50, 50)
        basic.pause(900)
        cuteBot.motors(0, 0)
        basic.pause(200)
        cuteBot.motors(45, -45)
        basic.pause(470)
        cuteBot.motors(0, 0)
        basic.pause(200)
    }
    basic.pause(1500)
})
`,
  },
  {
    id: 'horn', n: 0, title: 'Horn, headlights and rainbow LEDs', world: 'desk', spawn: 'centre', night: true,
    uses: ['Buzzer', 'Headlights', 'Rainbow LEDs', 'Button A', 'Button B'], keys: 'A honks the buzzer, B cycles the rainbow LEDs. Sound needs one click on the page first.',
    blurb: 'Shows the active buzzer on P0, the two RGB headlights and the two neopixels under the board.',
    code: `let strip = neopixel.create(DigitalPin.P15, 2, NeoPixelMode.RGB)
let hue = 0
input.onButtonPressed(Button.A, function () {
    cuteBot.colorLight(cuteBot.RGBLights.ALL, 0xffffff)
    music.playTone(Note.A, music.beat(BeatFraction.Half))
    music.rest(music.beat(BeatFraction.Eighth))
    music.playTone(Note.A, music.beat(BeatFraction.Half))
    cuteBot.closeheadlights()
})
input.onButtonPressed(Button.B, function () {
    hue = (hue + 60) % 360
    strip.setPixelColor(0, neopixel.hsl(hue, 99, 50))
    strip.setPixelColor(1, neopixel.hsl(hue + 180, 99, 50))
    strip.show()
})
basic.showIcon(IconNames.Happy)
strip.showRainbow(1, 360)
`,
  },
  {
    id: 'blank', n: 0, title: 'Blank program', world: 'floor', spawn: 'arena',
    uses: [], keys: '',
    blurb: 'Start from scratch. Everything in the API tab is available.',
    code: `basic.showIcon(IconNames.Heart)
basic.forever(function () {

})
`,
  },
];

export const PRESETS = [...CASES, ...EXTRAS];
export function getPreset(id) { return PRESETS.find(p => p.id === id); }
