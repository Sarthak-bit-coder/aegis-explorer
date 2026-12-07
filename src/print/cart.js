// Cartridge coordinates (Y up, centre of the housing) to the solid kernel's Z-up frame and back.
// Parts other than the housing halves are modelled directly at their cartridge positions so hardware lines up with no extra maths.
export const fromCart = ([x, y, z]) => [x, -z, y];
export const toCart = ([X, Y, Z]) => [X, Z, -Y];
