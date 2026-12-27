extends Node3D
## Strada Godot prototype bootstrap.
##
## Everything (sky, sun, world, car, HUD) is built from code so the
## scene file stays tiny and the whole prototype is reviewable text.
## Quality modes:
##   Low  - 0.65 render scale, no shadows, 35% of trees, no headlight
##   Auto - starts at 0.85 scale and steps down if FPS stays low
##   High - full scale, shadows, all trees, headlight spot

const RoadScript := preload("res://scripts/road_data.gd")
const WorldBuilderScript := preload("res://scripts/world_builder.gd")
const CarScript := preload("res://scripts/car.gd")

var road
var car
var camera: Camera3D
var sun: DirectionalLight3D
var trees_mm: MultiMesh
var tree_total := 0

var quality_mode := 0 # 0 low, 1 auto, 2 high
var auto_scale := 0.85
var _fps_ema := 60.0
var _auto_timer := 0.0
var _hud_timer := 0.0
var _frames := 0
var _demo_printed := 0

var touch_left := false
var touch_right := false
var touch_gas := false
var touch_brake := false

var stats_label: Label
var speed_label: Label
var status_label: Label
var world_built := false
var quality_buttons: Array[Button] = []


func _ready() -> void:
	# Environment, camera and HUD come first; the world itself is
	# built on the next idle frame. Even if world building ever failed
	# on a device, the player would see the sky, the HUD and the
	# build-status line instead of a bare clear-colour screen.
	road = RoadScript.new()
	_build_environment()
	_build_sun()
	_build_camera()
	_build_hud()
	call_deferred("_build_world")


func _on_build_progress(msg: String) -> void:
	if status_label != null:
		status_label.text = msg
	print("[proto] build: " + msg)


func _build_world() -> void:
	var builder = WorldBuilderScript.new()
	var stats: Dictionary = builder.build(self, road, _on_build_progress)
	trees_mm = stats["trees"]
	tree_total = int(stats["tree_count"])


	car = Node3D.new()
	car.name = "Car"
	car.set_script(CarScript)
	add_child(car)
	car.road = road
	car.reset_run()
	car.step(0.0)

	var demo := false
	for arg in OS.get_cmdline_user_args():
		if arg == "--demo":
			demo = true
	if DisplayServer.get_name() == "headless":
		demo = true
	car.auto_demo = demo

	world_built = true
	var initial := 0
	if not OS.has_feature("android"):
		initial = 2
	apply_quality(initial)
	_update_camera(0.0, true)
	_update_hud(0.0)
	if status_label != null:
		status_label.visible = false
	print("[proto] built segment: terrain_tris=%d road_tris=%d trees=%d rocks=%d demo=%s" % [
		int(stats["terrain_tris"]), int(stats["road_tris"]), tree_total, 260, str(demo)])
	if demo:
		print("[proto] demo drive active (headless or --demo)")
	print("[proto] READY")


func _build_environment() -> void:
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.22, 0.42, 0.72)
	sky_mat.sky_horizon_color = Color(0.78, 0.84, 0.92)
	sky_mat.ground_bottom_color = Color(0.25, 0.28, 0.22)
	sky_mat.ground_horizon_color = Color(0.78, 0.84, 0.92)
	sky_mat.sun_angle_max = 25.0
	var sky := Sky.new()
	sky.sky_material = sky_mat
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.65, 0.72, 0.85)
	env.ambient_light_energy = 0.55
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.fog_enabled = true
	env.fog_light_color = Color(0.78, 0.84, 0.92)
	env.fog_density = 0.0011
	env.set("fog_sky_affect", 0.35)
	var we := WorldEnvironment.new()
	we.name = "WorldEnvironment"
	we.environment = env
	add_child(we)


func _build_sun() -> void:
	sun = DirectionalLight3D.new()
	sun.name = "Sun"
	sun.rotation_degrees = Vector3(-48.0, -35.0, 0.0)
	sun.light_color = Color(1.0, 0.95, 0.85)
	sun.light_energy = 1.15
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 140.0
	add_child(sun)


func _build_camera() -> void:
	camera = Camera3D.new()
	camera.name = "Camera"
	camera.fov = 62.0
	camera.near = 0.05
	camera.far = 700.0
	camera.current = true
	add_child(camera)


func _process(delta: float) -> void:
	var dt := minf(delta, 0.05)
	_frames += 1
	if not world_built:
		_hud_timer += dt
		if _hud_timer >= 0.15:
			_hud_timer = 0.0
			_update_hud(dt)
		return

	# --- inputs (keyboard + on-screen touch buttons) ---
	var steer := 0.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT) or touch_left:
		steer += 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT) or touch_right:
		steer -= 1.0
	car.steer_input = steer
	car.throttle_input = 1.0 if (Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP) or touch_gas) else 0.0
	car.brake_input = 1.0 if (Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN) or touch_brake) else 0.0
	if Input.is_key_pressed(KEY_R):
		car.reset_run()

	car.step(dt)
	_update_camera(dt, false)

	_hud_timer += dt
	if _hud_timer >= 0.15:
		_hud_timer = 0.0
		_update_hud(dt)

	# --- auto quality: step render scale down if FPS stays low ---
	if quality_mode == 1 and not car.auto_demo:
		var fps := float(Engine.get_frames_per_second())
		_fps_ema = lerpf(_fps_ema, fps, clampf(dt * 0.5, 0.0, 1.0))
		_auto_timer += dt
		if _auto_timer >= 2.0:
			_auto_timer = 0.0
			if _fps_ema < 26.0 and auto_scale > 0.5:
				auto_scale = maxf(0.5, auto_scale - 0.15)
				get_viewport().scaling_3d_scale = auto_scale
				print("[proto] auto quality: scale -> %.2f (fps ema %.0f)" % [auto_scale, _fps_ema])
			elif _fps_ema > 57.0 and auto_scale < 0.85:
				auto_scale = minf(0.85, auto_scale + 0.1)
				get_viewport().scaling_3d_scale = auto_scale

	# --- headless/demo diagnostics for CI ---
	if car.auto_demo and _frames % 60 == 0:
		_demo_printed += 1
		print("[proto] frame %d  s=%.0fm speed=%.0fkm/h lat=%.1f" % [
			_frames, car.s, car.speed_kmh(), car.lateral])


func _update_camera(dt: float, snap: bool) -> void:
	if car == null:
		return
	var f: Vector3 = car.forward_vector()
	var car_pos: Vector3 = car.global_position
	var target_pos := car_pos - f * 9.0 + Vector3.UP * 3.4
	if snap:
		camera.global_position = target_pos
	else:
		var w := 1.0 - exp(-dt * 4.5)
		camera.global_position = camera.global_position.lerp(target_pos, clampf(w, 0.0, 1.0))
	var look_target := car_pos + f * 7.0 + Vector3.UP * 1.1
	if camera.global_position.distance_squared_to(look_target) > 0.01:
		camera.look_at(look_target, Vector3.UP)
	if not snap:
		var target_fov := 60.0 + 14.0 * clampf(car.speed / car.max_speed, 0.0, 1.0)
		camera.fov = lerpf(camera.fov, target_fov, clampf(dt * 2.0, 0.0, 1.0))


# ------------------------------------------------------------------ HUD

func _build_hud() -> void:
	var layer := CanvasLayer.new()
	layer.name = "HUD"
	add_child(layer)

	# Stats panel (top-left).
	var panel := Panel.new()
	panel.anchor_left = 0.0
	panel.anchor_top = 0.0
	panel.offset_left = 12.0
	panel.offset_top = 12.0
	panel.offset_right = 396.0
	panel.offset_bottom = 128.0
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.05, 0.07, 0.10, 0.55)
	style.corner_radius_top_left = 10
	style.corner_radius_top_right = 10
	style.corner_radius_bottom_left = 10
	style.corner_radius_bottom_right = 10
	style.content_margin_left = 14.0
	style.content_margin_right = 14.0
	style.content_margin_top = 10.0
	style.content_margin_bottom = 10.0
	panel.add_theme_stylebox_override("panel", style)
	layer.add_child(panel)

	stats_label = Label.new()
	stats_label.add_theme_font_size_override("font_size", 17)
	stats_label.add_theme_color_override("font_color", Color(0.95, 0.97, 1.0))
	stats_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	stats_label.set_anchors_preset(Control.PRESET_FULL_RECT)
	panel.add_child(stats_label)

	# Quality buttons (top-right): Low / Auto / High.
	var qnames := ["Low", "Auto", "High"]
	for i in range(3):
		var b := Button.new()
		b.text = qnames[i]
		b.custom_minimum_size = Vector2(84.0, 48.0)
		b.anchor_left = 1.0
		b.anchor_right = 1.0
		b.anchor_top = 0.0
		b.anchor_bottom = 0.0
		b.offset_left = -284.0 + float(i) * 92.0
		b.offset_right = b.offset_left + 84.0
		b.offset_top = 12.0
		b.offset_bottom = 60.0
		b.add_theme_font_size_override("font_size", 18)
		b.pressed.connect(_apply_quality_mode.bind(i))
		quality_buttons.append(b)
		layer.add_child(b)

	# Speed (bottom-centre).
	speed_label = Label.new()
	speed_label.text = "0 km/h"
	speed_label.add_theme_font_size_override("font_size", 44)
	speed_label.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	speed_label.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.6))
	speed_label.anchor_left = 0.5
	speed_label.anchor_right = 0.5
	speed_label.anchor_top = 1.0
	speed_label.anchor_bottom = 1.0
	speed_label.offset_left = -110.0
	speed_label.offset_right = 110.0
	speed_label.offset_top = -104.0
	speed_label.offset_bottom = -44.0
	speed_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	layer.add_child(speed_label)

	# Build-status line (top-centre), hidden once the world is ready.
	status_label = Label.new()
	status_label.text = "Building world..."
	status_label.add_theme_font_size_override("font_size", 20)
	status_label.add_theme_color_override("font_color", Color(1.0, 1.0, 1.0))
	status_label.add_theme_color_override("font_shadow_color", Color(0.0, 0.0, 0.0, 0.65))
	status_label.anchor_left = 0.5
	status_label.anchor_right = 0.5
	status_label.anchor_top = 0.0
	status_label.anchor_bottom = 0.0
	status_label.offset_left = -280.0
	status_label.offset_right = 280.0
	status_label.offset_top = 14.0
	status_label.offset_bottom = 50.0
	status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	layer.add_child(status_label)

	# Touch driving buttons.
	_add_touch_button(layer, "<", 0.0, 1.0, 16.0, -96.0, "left")
	_add_touch_button(layer, ">", 0.0, 1.0, 108.0, -96.0, "right")
	_add_touch_button(layer, "BRAKE", 1.0, 1.0, -296.0, -96.0, "brake")
	_add_touch_button(layer, "GAS", 1.0, 1.0, -196.0, -96.0, "gas")

	var reset_btn := Button.new()
	reset_btn.text = "RESET"
	reset_btn.anchor_left = 0.0
	reset_btn.anchor_top = 1.0
	reset_btn.offset_left = 16.0
	reset_btn.offset_right = 116.0
	reset_btn.offset_top = -150.0
	reset_btn.offset_bottom = -110.0
	reset_btn.add_theme_font_size_override("font_size", 16)
	reset_btn.pressed.connect(_on_reset_pressed)
	layer.add_child(reset_btn)


func _add_touch_button(parent: Node, text: String, anchor_x: float, anchor_y: float, off_left: float, off_top: float, key: String) -> void:
	var b := Button.new()
	b.text = text
	b.anchor_left = anchor_x
	b.anchor_right = anchor_x
	b.anchor_top = anchor_y
	b.anchor_bottom = anchor_y
	b.offset_left = off_left
	b.offset_top = off_top
	b.offset_right = off_left + 80.0
	b.offset_bottom = off_top + 80.0
	b.add_theme_font_size_override("font_size", 20)
	b.button_down.connect(_set_touch.bind(key, true))
	b.button_up.connect(_set_touch.bind(key, false))
	parent.add_child(b)


func _set_touch(key: String, pressed: bool) -> void:
	match key:
		"left":
			touch_left = pressed
		"right":
			touch_right = pressed
		"gas":
			touch_gas = pressed
		"brake":
			touch_brake = pressed


func _on_reset_pressed() -> void:
	if car != null:
		car.reset_run()


func _apply_quality_mode(mode: int) -> void:
	apply_quality(mode)


func apply_quality(mode: int) -> void:
	quality_mode = mode
	var qname := "Low"
	match mode:
		0:
			get_viewport().scaling_3d_scale = 0.65
			sun.shadow_enabled = false
			if trees_mm != null:
				trees_mm.visible_instance_count = int(float(tree_total) * 0.35)
			if car != null:
				car.set_headlight(false)
		1:
			qname = "Auto"
			auto_scale = 0.85
			get_viewport().scaling_3d_scale = auto_scale
			sun.shadow_enabled = false
			if trees_mm != null:
				trees_mm.visible_instance_count = int(float(tree_total) * 0.65)
			if car != null:
				car.set_headlight(false)
		2:
			qname = "High"
			get_viewport().scaling_3d_scale = 1.0
			sun.shadow_enabled = true
			if trees_mm != null:
				trees_mm.visible_instance_count = tree_total
			if car != null:
				car.set_headlight(true)
	for i in range(quality_buttons.size()):
		quality_buttons[i].disabled = (i == mode)
	print("[proto] quality = %s" % qname)


func _update_hud(_dt: float) -> void:
	if stats_label == null:
		return
	if car == null:
		stats_label.text = "Strada \u2014 Godot prototype\nBuilding world, please wait..."
		if speed_label != null:
			speed_label.text = ""
		return
	var fps := Engine.get_frames_per_second()
	var draws := int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME))
	var prims := int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME))
	var obj_mem := Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0
	var qname: String = ["Low", "Auto", "High"][quality_mode]
	var lines := [
		"STRADA — Godot prototype (Passo demo)",
		"FPS %d   draws %d   tris %d" % [fps, draws, prims],
		"Static mem %.0f MB   quality %s" % [obj_mem, qname],
		"WASD/arrows or touch buttons • R reset",
	]
	stats_label.text = "\n".join(lines)
	speed_label.text = "%d km/h" % int(car.speed_kmh())
