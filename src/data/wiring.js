// Every electrical connection in the dock and the cartridge. The 3D harness, the Wiring page
// diagram and its table all read from here. Pin numbers are a PROPOSED map, to confirm on the bench.

export const NETS = {
  '12V': { color: '#c62a1f', label: '12 V power' },
  '5V': { color: '#e8771a', label: '5 V power' },
  BAT: { color: '#b0322a', label: 'Battery (1S LiPo)' },
  GND: { color: '#1a1a1a', label: 'Ground' },
  STEP: { color: '#2f6fd6', label: 'Step / direction' },
  MOTOR: { color: '#6b737b', label: 'Stepper coils' },
  I2C: { color: '#2a9d5c', label: 'I2C bus' },
  PWM: { color: '#d9a21b', label: 'Servo signal (PWM)' },
  SENSE: { color: '#7b61c9', label: 'Sensor / switch input' },
  IO: { color: '#3aa0a8', label: 'Digital output' },
  RF: { color: '#8a939b', label: 'Wireless (no wire)' },
};

export const DOCK = [
  { id: 'w1', from: 'psu', to: 'driver-boards', net: '12V', what: '12 V motor supply', pins: 'PSU + / - to TMC2209 VM / GND' },
  { id: 'w2', from: 'psu', to: 'buck', net: '12V', what: '12 V into the buck converter', pins: 'PSU + / - to buck IN+ / IN-' },
  { id: 'w3', from: 'buck', to: 'controller', net: '5V', what: '5 V logic supply', pins: 'Buck OUT+ / OUT- to ESP32 5V pin / GND' },
  { id: 'w4', from: 'controller', to: 'driver-boards', net: 'STEP', what: 'Step, direction, enable', pins: 'GPIO25 STEP and GPIO26 DIR (lift); GPIO27 STEP and GPIO14 DIR (carousel); GPIO13 EN' },
  { id: 'w5', from: 'driver-boards', to: 'lift-motor', net: 'MOTOR', what: '4-wire stepper cable', pins: 'Driver 1 A1 A2 B1 B2' },
  { id: 'w6', from: 'driver-boards', to: 'carousel-motor', net: 'MOTOR', what: '4-wire stepper cable', pins: 'Driver 2 A1 A2 B1 B2' },
  { id: 'w7', from: 'controller', to: 'nfc-reader', net: 'I2C', what: 'NFC reader on I2C', pins: 'GPIO21 SDA, GPIO22 SCL, 3V3, GND' },
  { id: 'w8', from: 'controller', to: 'load-cell', net: 'SENSE', what: 'HX711 data and clock (cable loops to the moving carriage)', pins: 'GPIO34 DT (input only), GPIO32 SCK, 3V3, GND' },
  { id: 'w9', from: 'controller', to: 'limit-switches', net: 'SENSE', what: 'Bottom and top end stops', pins: 'GPIO33 bottom, GPIO19 top (internal pull-ups), GND' },
  { id: 'w10', from: 'controller', to: 'arm-servos', net: 'PWM', what: 'Two servo leads; power from the buck', pins: 'GPIO16 left, GPIO17 right; 5 V and GND from the buck' },
  { id: 'w11', from: 'controller', to: 'release-pin', net: 'PWM', what: 'Release servo lead; power from the buck', pins: 'GPIO18; 5 V and GND from the buck' },
  { id: 'w12', from: 'buck', to: 'slot-cups', net: '5V', what: 'Charge rail to every cup\'s pogo pins; enters the carousel through the turntable\'s centre hole as a coiled service loop', pins: 'Buck OUT+ / OUT- to a ring bus under the disc, then the two pogo pins in each cup' },
  { id: 'w13', from: 'controller', to: 'opt-display', net: 'IO', what: 'SPI display (optional part)', pins: 'SPI: GPIO23 MOSI, GPIO4 SCK, GPIO5 CS, GPIO2 DC', optional: true },
  { id: 'r1', from: 'nfc-reader', to: 'cart-nfc-tag', net: 'RF', what: 'Reads the module ID tag at the swap point', pins: '13.56 MHz NFC, no wire', wireless: true },
  { id: 'r2', from: 'controller', to: 'cart-esp32', net: 'RF', what: 'Sends the signed one-time approval token', pins: 'Bluetooth LE, no wire', wireless: true },
];

export const CARTRIDGE = [
  { id: 'c1', from: 'cart-pogo-pads', to: 'cart-charger', net: '5V', what: '5 V in while the cartridge sits in a cup', pins: 'Pads to TP4056 IN+ / IN-; swap the 1.2 k program resistor for 3 k (400 mA charge)' },
  { id: 'c2', from: 'cart-charger', to: 'cart-lipo', net: 'BAT', what: 'Charges the cell', pins: 'TP4056 B+ / B- to LiPo JST' },
  { id: 'c3', from: 'cart-charger', to: 'cart-esp32', net: 'BAT', what: 'Battery power to the board', pins: 'TP4056 OUT+ / OUT- to ESP32-C3 5V pin (on-board 3.3 V regulator) / GND' },
  { id: 'c4', from: 'cart-esp32', to: 'cart-servo', net: 'PWM', what: 'Latch servo lead', pins: 'GPIO4 signal; battery + and GND' },
  { id: 'c5', from: 'cart-esp32', to: 'cart-leds', net: 'IO', what: 'Red (armed) and green (ready) LEDs, each with a resistor', pins: 'GPIO6 red, GPIO7 green' },
  { id: 'c6', from: 'cart-switch', to: 'cart-esp32', net: 'SENSE', what: 'Seat-sense switch', pins: 'GPIO5 (internal pull-up), GND' },
];

// How a module gets charged, from the wall socket to the payload latch. Each step names the part that does it.
export const POWER_PATH = [
  ['psu', 'Wall to 12 V', 'The 12 V 5 A adapter plugs into the wall and feeds the dock.'],
  ['buck', '12 V to 5 V', 'The 10 A buck converter makes 5 V for the controller, the servos and the charge rail.'],
  ['slot-cups', 'Onto the carousel', 'A two-wire charge rail goes up through the turntable\'s centre hole as a coiled loop and rings the disc underside to every cup. The carousel never turns more than 288° from home, so the loop never winds up.'],
  ['slot-cups', 'Cup to module', 'Two spring pogo pins in each cup press on the brass pads under the module. No plug: setting a module in any cup connects it.'],
  ['cart-pogo-pads', 'Pads to charger', 'The pads feed the TP4056 charger board inside the module (IN+ and IN-).'],
  ['cart-charger', 'Charger to battery', 'The TP4056 charges the cell at 400 mA (3 kΩ program resistor) and stops when it is full. A light pipe shows its charge LED; the cup\'s green light shows full.'],
  ['cart-battery-sled', 'Where the battery goes', 'The 400 mAh LiPo rides in the slide-out sled at the +x end, under the LEDs. Pull the tab to swap it; its JST plug meets the charger lead at the sled\'s inner stop.'],
  ['cart-esp32', 'Battery to the module\'s brain', 'The charger\'s protected output powers the ESP32-C3 and the latch servo, so the module works on its own once it leaves the cup.'],
];

export const NOTES = [
  'Pin numbers are a proposed map. Confirm every pin on the bench before soldering.',
  'The MG90S is commonly listed for 4.8 to 6 V. A 1S LiPo gives 3.7 to 4.2 V, so check the latch servo\'s torque on the bench (or add a small boost converter).',
  'The HX711 rides on the lift carriage, so its cable needs a service loop or drag chain.',
  'Grounds are shared: PSU, buck, ESP32 and drivers all meet at one ground point.',
  'Power budget: the firmware moves one mechanism at a time and pauses cup charging while the arm servos move, so the 5 V rail peaks near 6 A, not 11 A.',
  'GPIO12, 0, 2 and 15 are boot strapping pins on the ESP32; keep them off switches and drivers.',
  'The optional SPI display uses GPIO2 (DC) and GPIO5 (CS), both strapping pins, because no other output pin is free on this board. Leave the display unplugged while flashing, or move it to a second board.',
  'The carousel turns back and forth within 288° of home (five slots, 72° apart) instead of all the way round, so the charge rail needs a coiled loop, not a slip ring.',
];
