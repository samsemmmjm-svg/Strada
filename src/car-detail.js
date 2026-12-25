// How much car the player's own machine is asked to draw.
//
// The seven player chassis ship twice. The full shell is between 79,326 and
// 121,220 triangles of body plus between 36,760 and 40,560 of wheels, and it
// carries the bonded glasshouse, the lamp covers, the wing linkage, the
// calipers, the tyre flex and the beads and dirt on the paint. The compact
// shell of the same car is between 6,826 and 8,906 triangles of body plus
// 1,384 of wheels, and it is the model the traffic and the wet-road
// stand-in have always used. Both are already in the archive and both are
// already fetched before the first frame.
//
// A weak handset was given the full shell. Measured in this project, one
// weak-handset frame of the Folgore 91 drew 676,574 triangles, of which the
// car alone was 143,160, and the owner's own phone reports fewer than ten
// frames a second. Nobody on a phone that small can see the difference
// between the two shells from the chase camera, and everybody can feel it
// in the frame time, so a weak handset drives the compact car while it is
// moving and is given the full one back the moment it stops, for the
// garage, the photo mode and the menu. A desktop and a capable phone never
// leave the full shell, because there is nothing there to save and a car
// that changes detail for no reason is a worse game.
//
// The choice is a pure function of the device tier and whether the car is
// at rest, so it can be reasoned about and tested without a renderer.
export function carDetail(weak,still){
  return !!(weak&&!still)
}
