/* Eclipse Saga: where the joints of each creature are, so its 3D model can move its limbs.
   A model made from a painting looks like the painting from the front, so every joint is given as a point ON THE PAINTING:
   x from 0 (left edge) to 1 (right edge), y from 0 (top) to 1 (bottom) of art/<name>_cut.png.
   One line per limb:  [name, jointX, jointY, tipX, tipY, reach, idle, speed, attack, parent]
     joint   where the limb is attached and turns
     tip     the far end of the limb (gives its direction)
     reach   how wide the limb is to each side of that line, as a share of the picture's height (a wing is wide, a tail narrow)
     idle    how far it swings while standing, in radians      speed   how fast it swings
     attack  how far it is raised and brought down in an attack, in radians (0 = takes no part)
     parent  the name of the limb it is attached to (left out or null = the body)
     front   for something held in front of the body, such as a sword across the legs: only the part of the model nearer
             the viewer than this share of its depth (0 back, 1 front) belongs to the limb
   To add a creature for a later book: paint it, make its model (tools/run_3d.ps1), and add its limbs here. */
export const RIGS = {
  // heroes in battle: the sword turns at the wrist
  kai2_b: [['sword', 0.27, 0.235, 0.47, 0.01, 0.06, 0.03, 1.3, 0.9], ['arm', 0.68, 0.42, 0.95, 0.52, 0.07, 0.04, 1.6, 0.15], ['head', 0.50, 0.37, 0.50, 0.20, 0.12, 0.025, 1.1, 0]],
  kai_awake_b: [['sword', 0.29, 0.225, 0.37, 0.01, 0.06, 0.03, 1.3, 0.9], ['arm', 0.70, 0.42, 0.95, 0.47, 0.07, 0.04, 1.6, 0.15], ['head', 0.47, 0.37, 0.47, 0.16, 0.13, 0.025, 1.1, 0]],
  lyra_b: [['rod', 0.22, 0.24, 0.12, 0.04, 0.09, 0.03, 1.4, -0.8], ['arm', 0.72, 0.42, 0.95, 0.47, 0.08, 0.04, 1.6, 0.15], ['head', 0.50, 0.33, 0.50, 0.12, 0.2, 0.02, 1.0, 0]],
  ren_b: [['spear', 0.44, 0.23, 0.45, 0.01, 0.05, 0.03, 1.3, 0.8], ['arm', 0.72, 0.47, 0.97, 0.50, 0.07, 0.04, 1.6, 0.15], ['head', 0.52, 0.42, 0.52, 0.30, 0.1, 0.025, 1.1, 0]],
  kai_final_b: [['sword', 0.27, 0.235, 0.40, 0.01, 0.06, 0.03, 1.3, 0.9], ['arm', 0.70, 0.42, 0.96, 0.50, 0.07, 0.04, 1.6, 0.15], ['head', 0.47, 0.37, 0.47, 0.20, 0.12, 0.025, 1.1, 0]],
  // Suri: the bow arm lifts and drops as she looses; the two halves of the bow ride on that arm and bend; the string arm pulls back
  suri_b: [['bowarm', 0.66, 0.29, 0.93, 0.30, 0.06, 0.025, 1.3, 0.32], ['bowtop', 0.93, 0.30, 0.82, 0.01, 0.09, 0, 1, -0.12, 'bowarm'], ['bowlow', 0.93, 0.31, 0.882, 0.526, 0.06, 0, 1, 0.12, 'bowarm'],   // bowlow stops short of the bow's end, so the boot below it is left alone
    ['draw', 0.27, 0.31, 0.06, 0.31, 0.07, 0.03, 1.6, 0.3], ['head', 0.42, 0.27, 0.43, 0.08, 0.12, 0.025, 1.1, 0], ['braid', 0.47, 0.30, 0.50, 0.56, 0.035, 0.04, 1.8, 0]],
  // Vega: the sword turns at the wrist, as Kai's does; the edges of the torn cloak stir
  vega_b: [['sword', 0.385, 0.19, 0.40, 0.01, 0.05, 0.03, 1.3, 0.9], ['arm', 0.64, 0.38, 0.96, 0.46, 0.06, 0.04, 1.6, 0.15], ['head', 0.49, 0.34, 0.49, 0.21, 0.08, 0.02, 1.1, 0],
    ['capeR', 0.20, 0.45, 0.04, 0.78, 0.08, 0.035, 1.2, 0], ['capeL', 0.80, 0.52, 0.96, 0.80, 0.08, 0.035, 1.35, 0]],
  /* EVO-RIGS-START the evolved heroes (the hero stories), from art/<hero>_evo_b_cut.png. They move like their normal selves. */
  // Lyra, Lightkeeper: the lamp-staff is held up in one hand and brought down; the other arm points; the wide hat nods a little
  lyra_evo_b: [['rod', 0.33, 0.21, 0.37, 0.01, 0.07, 0.03, 1.4, 0.7], ['arm', 0.64, 0.42, 0.93, 0.47, 0.07, 0.04, 1.6, 0.15], ['head', 0.50, 0.37, 0.52, 0.20, 0.14, 0.02, 1.0, 0]],
  // Ren, Roadguard: the spear with its pennant turns at the raised hand; the edges of the white mantle stir
  ren_evo_b: [['spear', 0.42, 0.205, 0.43, 0.01, 0.07, 0.03, 1.3, 0.8], ['arm', 0.66, 0.41, 0.95, 0.47, 0.06, 0.04, 1.6, 0.15], ['head', 0.50, 0.39, 0.50, 0.26, 0.08, 0.025, 1.1, 0],
    ['capeR', 0.25, 0.55, 0.06, 0.80, 0.08, 0.035, 1.2, 0], ['capeL', 0.80, 0.60, 0.95, 0.82, 0.08, 0.035, 1.35, 0]],
  // Suri, Wayfinder: the arm that looses points and lifts; the bow at her side sways; the braid swings
  suri_evo_b: [['point', 0.70, 0.25, 0.95, 0.24, 0.06, 0.03, 1.4, 0.28], ['bow', 0.08, 0.36, 0.14, 0.03, 0.06, 0.02, 1.2, 0.12], ['head', 0.52, 0.25, 0.52, 0.06, 0.13, 0.025, 1.1, 0],
    ['braid', 0.62, 0.30, 0.78, 0.44, 0.04, 0.04, 1.8, 0]],
  // Vega, Bloom Knight: the sword turns at the wrist, as before; the edges of the green cloak stir
  vega_evo_b: [['sword', 0.36, 0.20, 0.355, 0.01, 0.05, 0.03, 1.3, 0.9], ['arm', 0.68, 0.40, 0.97, 0.45, 0.06, 0.04, 1.6, 0.15], ['head', 0.50, 0.32, 0.50, 0.17, 0.09, 0.02, 1.1, 0],
    ['capeR', 0.20, 0.55, 0.04, 0.82, 0.09, 0.035, 1.2, 0], ['capeL', 0.80, 0.55, 0.96, 0.82, 0.09, 0.035, 1.35, 0]],
  /* EVO-RIGS-END */
  /* B3-RIGS-START the heroes of Book Three, from art/tavi_cut.png, art/wick_cut.png and their evolved battle poses */
  // Tavi: the kite-hook turns at the raised fist; the other arm points; the two tails of the scarf stir
  tavi: [['hook', 0.385, 0.235, 0.42, 0.01, 0.05, 0.03, 1.3, 0.9], ['arm', 0.68, 0.47, 0.97, 0.49, 0.06, 0.04, 1.6, 0.15], ['head', 0.53, 0.42, 0.52, 0.27, 0.10, 0.025, 1.1, 0],
    ['scarfR', 0.36, 0.49, 0.06, 0.62, 0.07, 0.035, 1.2, 0], ['scarfL', 0.68, 0.54, 0.84, 0.66, 0.05, 0.035, 1.35, 0]],
  // Tavi, Raincaster: the hook with its rainbow ribbon; the scarf and the two edges of the long coat stir
  tavi_evo_b: [['hook', 0.345, 0.245, 0.43, 0.01, 0.07, 0.03, 1.3, 0.9], ['arm', 0.66, 0.46, 0.97, 0.50, 0.06, 0.04, 1.6, 0.15], ['head', 0.52, 0.40, 0.50, 0.23, 0.10, 0.025, 1.1, 0],
    ['scarfR', 0.36, 0.47, 0.05, 0.55, 0.07, 0.035, 1.2, 0], ['coatR', 0.25, 0.62, 0.10, 0.82, 0.08, 0.03, 1.2, 0], ['coatL', 0.78, 0.62, 0.90, 0.80, 0.08, 0.03, 1.35, 0]],
  // Wick: the raised arm waves and comes down for a move; the other arm lifts a little; the ring on its cap nods
  wick: [['wave', 0.29, 0.31, 0.10, 0.08, 0.10, 0.05, 1.6, 0.7], ['arm', 0.70, 0.56, 0.93, 0.53, 0.07, 0.04, 1.6, 0.25], ['ring', 0.49, 0.16, 0.49, 0.03, 0.09, 0.03, 1.2, 0]],
  // Wick, Lamplighter: the same, with the brass leaf on the ring
  wick_evo_b: [['wave', 0.27, 0.35, 0.09, 0.10, 0.10, 0.05, 1.6, 0.7], ['arm', 0.76, 0.56, 0.94, 0.59, 0.07, 0.04, 1.6, 0.25], ['ring', 0.51, 0.19, 0.56, 0.03, 0.09, 0.03, 1.2, 0]],
  /* B3-RIGS-END */
  imp: [['wing', 0.62, 0.30, 0.90, 0.12, 0.17, 0.18, 5.0, 0], ['armR', 0.36, 0.36, 0.12, 0.50, 0.13, 0.06, 2.0, 0.5], ['armL', 0.58, 0.36, 0.80, 0.45, 0.13, 0.06, 2.3, 0.5],
    ['tail', 0.62, 0.60, 0.85, 0.72, 0.08, 0.2, 2.2, 0], ['head', 0.44, 0.30, 0.42, 0.12, 0.13, 0.04, 1.4, 0.1]],
  crawler: [['clawR', 0.22, 0.34, 0.14, 0.06, 0.14, 0.08, 1.6, 0.5], ['clawL', 0.72, 0.34, 0.74, 0.05, 0.14, 0.08, 1.9, 0.5], ['legsR', 0.30, 0.62, 0.06, 0.74, 0.13, 0.05, 3.0, 0],
    ['legsL', 0.72, 0.62, 0.95, 0.74, 0.13, 0.05, 3.4, 0], ['eyes', 0.56, 0.32, 0.56, 0.14, 0.07, 0.06, 2.0, 0]],
  drake: [['head', 0.30, 0.42, 0.06, 0.50, 0.2, 0.05, 1.5, 0.3], ['tail', 0.80, 0.50, 0.96, 0.62, 0.14, 0.12, 1.8, 0]],
  stalker: [['head', 0.26, 0.40, 0.04, 0.48, 0.17, 0.05, 1.5, 0.3], ['tail', 0.80, 0.42, 0.94, 0.32, 0.12, 0.15, 2.0, 0]],
  gargoyle: [['wingR', 0.33, 0.27, 0.07, 0.12, 0.22, 0.14, 4.0, 0], ['wingL', 0.62, 0.27, 0.92, 0.08, 0.24, 0.14, 4.0, 0], ['armR', 0.34, 0.48, 0.18, 0.68, 0.1, 0.05, 1.6, 0.45],
    ['armL', 0.62, 0.48, 0.66, 0.66, 0.09, 0.05, 1.9, 0.45], ['tail', 0.62, 0.72, 0.86, 0.80, 0.07, 0.15, 2.0, 0], ['head', 0.42, 0.36, 0.38, 0.24, 0.1, 0.04, 1.3, 0.1]],
  warden: [['armR', 0.30, 0.50, 0.10, 0.78, 0.11, 0.04, 1.3, 0.5], ['armL', 0.72, 0.50, 0.90, 0.78, 0.11, 0.04, 1.5, 0.5], ['head', 0.42, 0.44, 0.42, 0.20, 0.28, 0.03, 1.1, 0.12]],
  golem: [['armR', 0.30, 0.30, 0.12, 0.52, 0.13, 0.03, 1.0, 0.55], ['armL', 0.75, 0.33, 0.85, 0.55, 0.12, 0.03, 1.2, 0.4], ['head', 0.42, 0.14, 0.42, 0.04, 0.07, 0.03, 0.9, 0]],
  harpy: [['wingR', 0.36, 0.38, 0.08, 0.15, 0.22, 0.16, 4.5, 0], ['wingL', 0.55, 0.36, 0.88, 0.10, 0.26, 0.16, 4.5, 0], ['armR', 0.40, 0.52, 0.20, 0.68, 0.07, 0.06, 2.0, 0.5],
    ['armL', 0.60, 0.52, 0.72, 0.68, 0.07, 0.06, 2.2, 0.5], ['legs', 0.55, 0.70, 0.62, 0.95, 0.09, 0.06, 2.0, 0]],
  vega: [['armL', 0.68, 0.22, 0.85, 0.35, 0.1, 0.05, 1.4, 0.4], ['armR', 0.30, 0.20, 0.08, 0.15, 0.06, 0.04, 1.2, 0.2], ['head', 0.42, 0.17, 0.42, 0.05, 0.09, 0.03, 1.0, 0]],
  shade: [['armR', 0.38, 0.32, 0.12, 0.44, 0.07, 0.07, 1.5, 0.5], ['head', 0.42, 0.22, 0.42, 0.10, 0.09, 0.04, 1.1, 0], ['cloak', 0.70, 0.35, 0.92, 0.15, 0.14, 0.08, 1.5, 0],
    ['robe', 0.50, 0.62, 0.50, 0.95, 0.3, 0.04, 1.2, 0]],
  lord: [['armR', 0.36, 0.30, 0.18, 0.38, 0.14, 0.06, 1.2, 0.4], ['armL', 0.60, 0.30, 0.80, 0.38, 0.14, 0.06, 1.35, 0.4], ['head', 0.47, 0.26, 0.47, 0.14, 0.08, 0.03, 1.0, 0],
    ['robe', 0.50, 0.62, 0.50, 0.95, 0.35, 0.03, 1.1, 0]],
  dragon1: [['wing', 0.55, 0.42, 0.85, 0.25, 0.22, 0.1, 3.0, 0], ['head', 0.30, 0.42, 0.22, 0.15, 0.25, 0.05, 1.4, 0.2], ['tail', 0.70, 0.80, 0.95, 0.92, 0.1, 0.08, 1.8, 0]],
  dragon2: [['wing', 0.50, 0.36, 0.85, 0.12, 0.22, 0.14, 3.5, 0], ['head', 0.28, 0.42, 0.12, 0.15, 0.14, 0.05, 1.4, 0.25], ['tail', 0.70, 0.62, 0.92, 0.60, 0.09, 0.12, 1.9, 0]],
  dragon3: [['wingR', 0.38, 0.33, 0.08, 0.12, 0.26, 0.16, 3.5, 0], ['wingL', 0.62, 0.40, 0.90, 0.12, 0.26, 0.16, 3.5, 0], ['head', 0.40, 0.33, 0.33, 0.18, 0.1, 0.05, 1.4, 0.25],
    ['tail', 0.75, 0.72, 0.88, 0.80, 0.1, 0.1, 1.8, 0]]
};
