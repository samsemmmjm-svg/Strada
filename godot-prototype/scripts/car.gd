extends Node3D
## Arcade car parameterized by the road (arc length + lateral offset).
##
## No physics bodies, no raycasts: position comes straight from the
## road samples, so the per-frame cost is a handful of lerps. The
## trade-off (no free driving off the ribbon) is fine for a road game
## and for this perf prototype.

const MAX_SPEED := 42.0 # m/s ~ 151 km/h
const ACCEL := 12.0
const BRAKE_DECEL := 20.0
const ROAD_HALF_WIDTH := 3.6
const LAT_LIMIT := 11.0
const CarModelScript := preload("res://scripts/car_model.gd")
const FALCO_PATH := "res://assets/falco-lite.car"

var road = null
var s := 12.0
var lateral := 0.0
var heading_offset := 0.0 # + = steering left
var speed := 0.0
var steer_input := 0.0 # + = left (A / <), - = right (D / >)
var throttle_input := 0.0
var brake_input := 0.0
var max_speed := MAX_SPEED
var auto_demo := false
var run_time := 0.0
var last_finish_time := 0.0
var finished := false

var falco_tint: Color = Color8(24, 78, 138) # Riviera blue, matching the v2 concepts
var _body_root: Node3D
var _steer_pivots: Array[Node3D] = []
var _spin_pivots: Array[Node3D] = []
var _headlight: SpotLight3D
var _time := 0.0


func _ready() -> void:
	_build_visuals()


func reset_run() -> void:
	s = 12.0
	lateral = 0.0
	heading_offset = 0.0
	speed = 0.0
	run_time = 0.0
	finished = false


func speed_kmh() -> float:
	return speed * 3.6


func progress() -> float:
	if road == null:
		return 0.0
	return clampf(s / road.length, 0.0, 1.0)


func set_headlight(on: bool) -> void:
	if _headlight != null:
		_headlight.visible = on


func forward_vector() -> Vector3:
	var f := -global_transform.basis.z
	if f.length_squared() < 0.0001:
		return Vector3(0.0, 0.0, -1.0)
	return f.normalized()


func _build_visuals() -> void:
	_body_root = Node3D.new()
	_body_root.name = "Body"
	add_child(_body_root)
	var ok: bool = CarModelScript.build_into(_body_root, self, FALCO_PATH, falco_tint, _steer_pivots, _spin_pivots)
	if not ok:
		print("[car] fleet model failed to load, falling back to box body")
		_build_box_body()
	_headlight = SpotLight3D.new()
	_headlight.position = Vector3(0.0, 0.85, -2.0)
	_headlight.spot_range = 45.0
	_headlight.spot_angle = 30.0
	_headlight.light_energy = 2.0
	_headlight.visible = false
	add_child(_headlight)


func _build_box_body() -> void:

	var paint := StandardMaterial3D.new()
	paint.albedo_color = Color(0.72, 0.08, 0.06)
	paint.metallic = 0.55
	paint.roughness = 0.35

	var glass := StandardMaterial3D.new()
	glass.albedo_color = Color(0.05, 0.08, 0.12)
	glass.metallic = 0.8
	glass.roughness = 0.15

	var dark := StandardMaterial3D.new()
	dark.albedo_color = Color(0.08, 0.08, 0.09)
	dark.roughness = 0.9

	_main_box(_body_root, Vector3(1.8, 0.5, 4.3), Vector3(0.0, 0.62, 0.0), paint)
	_main_box(_body_root, Vector3(1.66, 0.3, 1.1), Vector3(0.0, 0.82, -1.75), paint) # hood
	_main_box(_body_root, Vector3(1.58, 0.52, 2.0), Vector3(0.0, 1.08, 0.3), glass) # cabin
	_main_box(_body_root, Vector3(1.5, 0.09, 1.7), Vector3(0.0, 1.38, 0.3), paint) # roof
	_main_box(_body_root, Vector3(1.72, 0.07, 0.45), Vector3(0.0, 1.06, 2.12), dark) # spoiler
	for sx in [-0.6, 0.6]:
		_main_box(_body_root, Vector3(0.09, 0.35, 0.09), Vector3(sx, 0.88, 2.12), dark)

	# Lights (emissive only; the SpotLight is toggled by quality).
	var head_mat := StandardMaterial3D.new()
	head_mat.albedo_color = Color(1.0, 0.95, 0.8)
	head_mat.emission_enabled = true
	head_mat.emission = Color(1.0, 0.9, 0.65)
	head_mat.emission_energy_multiplier = 2.5
	var tail_mat := StandardMaterial3D.new()
	tail_mat.albedo_color = Color(0.8, 0.05, 0.05)
	tail_mat.emission_enabled = true
	tail_mat.emission = Color(1.0, 0.1, 0.08)
	tail_mat.emission_energy_multiplier = 1.8
	for sx in [-0.58, 0.58]:
		_main_box(_body_root, Vector3(0.34, 0.15, 0.06), Vector3(sx, 0.72, -2.16), head_mat)
		_main_box(_body_root, Vector3(0.38, 0.13, 0.06), Vector3(sx, 0.74, 2.16), tail_mat)


	# Wheels: steer pivot (yaw) -> spin pivot (roll) -> tire + spokes.
	var tire_mat := StandardMaterial3D.new()
	tire_mat.albedo_color = Color(0.05, 0.05, 0.06)
	tire_mat.roughness = 0.95
	var spoke_mat := StandardMaterial3D.new()
	spoke_mat.albedo_color = Color(0.65, 0.66, 0.68)
	spoke_mat.metallic = 0.6
	spoke_mat.roughness = 0.4
	var wheel_positions := [
		Vector3(-0.95, 0.34, -1.45), Vector3(0.95, 0.34, -1.45),
		Vector3(-0.95, 0.34, 1.45), Vector3(0.95, 0.34, 1.45),
	]
	for idx in range(wheel_positions.size()):
		var steer_pivot := Node3D.new()
		steer_pivot.position = wheel_positions[idx]
		add_child(steer_pivot)
		var spin_pivot := Node3D.new()
		steer_pivot.add_child(spin_pivot)
		var tire := MeshInstance3D.new()
		var tire_mesh := CylinderMesh.new()
		tire_mesh.top_radius = 0.34
		tire_mesh.bottom_radius = 0.34
		tire_mesh.height = 0.24
		tire_mesh.radial_segments = 14
		tire.mesh = tire_mesh
		tire.material_override = tire_mat
		tire.rotation.z = PI / 2.0
		spin_pivot.add_child(tire)
		for spoke_rot in [0.0, PI / 4.0]:
			var spoke := MeshInstance3D.new()
			var spoke_mesh := BoxMesh.new()
			spoke_mesh.size = Vector3(0.26, 0.56, 0.1) if spoke_rot == 0.0 else Vector3(0.26, 0.1, 0.56)
			spoke.mesh = spoke_mesh
			spoke.material_override = spoke_mat
			spoke.rotation.x = spoke_rot
			spin_pivot.add_child(spoke)
		if idx < 2:
			_steer_pivots.append(steer_pivot)
		_spin_pivots.append(spin_pivot)


func _main_box(parent_node: Node3D, size: Vector3, pos: Vector3, mat: Material) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = mat
	mi.position = pos
	parent_node.add_child(mi)
	return mi


func step(dt: float) -> void:
	if road == null:
		return
	dt = minf(dt, 0.05)
	_time += dt
	if not finished:
		run_time += dt

	var steer := steer_input
	var throttle := throttle_input
	var brake := brake_input
	if auto_demo:
		# Gentle demo driver: aim at a slowly wandering lane target.
		# heading_offset + = left; lateral + = toward +side (right).
		# Moving toward +side needs heading_offset < 0, hence the
		# negative gain on the lateral error.
		var target_lat := sin(s * 0.004) * 1.4
		var desired := clampf(-(target_lat - lateral) * 0.22, -0.45, 0.45)
		steer = clampf((desired - heading_offset) * 3.0, -1.0, 1.0)
		throttle = 0.65
		brake = 0.0

	var offroad := absf(lateral) > ROAD_HALF_WIDTH
	var power := throttle * ACCEL * (1.0 - clampf(speed / MAX_SPEED, 0.0, 1.0))
	speed += (power - brake * BRAKE_DECEL) * dt
	speed -= speed * (0.010 + (0.05 if offroad else 0.0)) * dt * 10.0 * 0.1
	speed = clampf(speed, 0.0, MAX_SPEED)
	if offroad and speed > 14.0:
		speed = move_toward(speed, 14.0, 10.0 * dt)

	var effectiveness := clampf(speed / 6.0, 0.0, 1.0) / (1.0 + speed * 0.015)
	heading_offset += steer * dt * 2.0 * effectiveness
	# Proportional grip decay: a constant-rate move_toward would erase
	# small heading inputs each frame at speed and make steering dead.
	heading_offset *= exp(-dt * (1.1 + speed * 0.015))
	heading_offset = clampf(heading_offset, -0.62, 0.62)

	# heading_offset + = left = toward -side.
	s += cos(heading_offset) * speed * dt
	lateral += -sin(heading_offset) * speed * dt
	if absf(lateral) > LAT_LIMIT:
		lateral = clampf(lateral, -LAT_LIMIT, LAT_LIMIT)
		heading_offset *= 0.3
		speed = move_toward(speed, 0.0, 25.0 * dt)

	if s >= road.length - 15.0 and not finished:
		finished = true
		last_finish_time = run_time
		print("[proto] segment finished in %.1f s" % run_time)
	if s > road.length - 5.0:
		reset_run()

	var smp: Dictionary = road.sample_at(s)
	var center: Vector3 = smp["center"]
	var side: Vector3 = smp["side"]
	var tangent: Vector3 = smp["tangent"]
	var ground_y: float = road.terrain_height(s, lateral)
	var pos := center + side * lateral
	pos.y = ground_y + 0.36

	var f := tangent.rotated(Vector3.UP, heading_offset).normalized()
	var right := f.cross(Vector3.UP).normalized()
	var up := right.cross(f).normalized()
	global_transform = Transform3D(Basis(right, up, -f), pos)

	# Visual feedback.
	if _body_root != null:
		var rumble := sin(_time * 42.0) * 0.035 if offroad else 0.0
		_body_root.position.y = rumble
		_body_root.rotation.z = -steer * clampf(speed / MAX_SPEED, 0.0, 1.0) * 0.05
		_body_root.rotation.x = -throttle * 0.012 + brake * 0.02
	for pivot in _steer_pivots:
		pivot.rotation.y = lerpf(pivot.rotation.y, steer * 0.42, clampf(dt * 10.0, 0.0, 1.0))
	for pivot in _spin_pivots:
		pivot.rotation.x -= speed * dt / 0.34
