extends RefCounted
## One alpine segment of the Strada road, as pure data.
##
## The car is parameterized by arc length `s` along the segment and a
## lateral offset, exactly like the web game's drive state. That makes
## sampling O(1) (direct index), keeps the car glued to the road, and
## needs no physics queries at all — one of the reasons this prototype
## stays cheap on a weak GPU.

const SAMPLE_STEP := 4.0
const SAMPLE_COUNT := 601 # 0..2400 m
const LENGTH := 2400.0
const ROAD_HALF_WIDTH := 3.6

# Instance mirrors of the consts above: other scripts read these
# (script constants are not reliably accessible through an instance).
var length := LENGTH
var sample_count := SAMPLE_COUNT
var sample_step := SAMPLE_STEP
var road_half_width := ROAD_HALF_WIDTH

var centers: Array[Vector3] = []
var tangents: Array[Vector3] = []
var sides: Array[Vector3] = []
var headings: Array[float] = []


func _init() -> void:
	_build()


## Heading (radians around Y). 0 = travel toward -Z.
## Positive heading turns toward -X (screen-left when facing -Z).
func heading_at(s: float) -> float:
	return sin(s * 0.0035) * 0.62 + sin(s * 0.0011 + 1.3) * 0.42 + sin(s * 0.011) * 0.08


## Road elevation in metres. Climbs ~125 m over the segment with two
## long undulations so grades stay in a believable 0-12% band.
func elevation_at(s: float) -> float:
	var e := s * 0.052 + sin(s * 0.0075) * 5.0 + sin(s * 0.0023 + 1.0) * 13.0
	return e - 13.0 * sin(1.0) # start at y = 0


func _build() -> void:
	var pos := Vector3.ZERO
	for i in range(SAMPLE_COUNT):
		var s := float(i) * SAMPLE_STEP
		var th := heading_at(s)
		var horiz := Vector3(sin(th), 0.0, -cos(th))
		if i > 0:
			pos += horiz * SAMPLE_STEP
		pos.y = elevation_at(s)
		centers.append(pos)
		headings.append(th)
		# Side vector: perpendicular to travel, +X when facing -Z.
		sides.append(horiz.cross(Vector3.UP).normalized())
		var s_prev := maxf(s - SAMPLE_STEP, 0.0)
		var s_next := minf(s + SAMPLE_STEP, LENGTH)
		var slope := (elevation_at(s_next) - elevation_at(s_prev)) / (s_next - s_prev)
		tangents.append(Vector3(horiz.x, slope, horiz.z).normalized())


## Interpolated frame at arc length s.
func sample_at(s: float) -> Dictionary:
	var f := clampf(s / SAMPLE_STEP, 0.0, float(SAMPLE_COUNT - 1))
	var i0 := int(floor(f))
	var i1 := mini(i0 + 1, SAMPLE_COUNT - 1)
	var t := f - float(i0)
	return {
		"index": i0,
		"center": centers[i0].lerp(centers[i1], t),
		"tangent": tangents[i0].lerp(tangents[i1], t).normalized(),
		"side": sides[i0].lerp(sides[i1], t).normalized(),
		"heading": lerpf(headings[i0], headings[i1], t),
	}


## Terrain height at (s, lateral). Flat under the road, then a hillside
## that steepens with distance, gentle noise, and a far ridge so the
## segment sits in a valley. Shared by the terrain mesh, the scatter
## placement and the car, so everything agrees by construction.
func terrain_height(s: float, lateral: float) -> float:
	var base := elevation_at(s)
	var a := absf(lateral)
	if a <= 4.5:
		return base - 0.05 * (a / 4.5)
	var beyond := a - 4.5
	var rise := pow(beyond, 1.28) * 0.14
	var m := clampf(beyond / 16.0, 0.0, 1.0)
	var noise := (sin(s * 0.021 + lateral * 0.13) * 1.1 + sin(s * 0.0043 - lateral * 0.047 + 2.0) * 1.8) * m
	var side_amp := 1.0 + 0.18 * sin(s * 0.0016 + (0.0 if lateral >= 0.0 else 2.1))
	var ridge := smoothstep(30.0, 85.0, a) * (10.0 + 8.0 * sin(s * 0.004 + lateral * 0.015))
	return base + (rise + noise) * side_amp + ridge
