extends RefCounted
## Builds a real fleet car (web Strada `.car` binary) as Godot meshes.
##
## The binary layout mirrors vehicleData() in the web game's
## src/motor.js: magic, six floats (wheel offset/radius/front radius,
## rear/front/tail z), then two vertex groups (body, wheel) of
## Int16 vertices (position/12000, normal, two finish bytes) and
## UInt32 indices. Triangles are bucketed by their finish id and
## given Godot materials matching finishColor() in motor.js.

const PAINT := 0


static func build_into(body_parent: Node3D, car_parent: Node3D, path: String, tint: Color, steer_pivots: Array, spin_pivots: Array) -> bool:
	var bytes: PackedByteArray = FileAccess.get_file_as_bytes(path)
	if bytes.size() < 28:
		print("[car] model file missing or empty: ", path)
		return false
	if bytes.decode_u32(0) != 0x31525453:
		print("[car] bad magic in ", path)
		return false
	var offset: float = bytes.decode_float(4)
	var radius: float = bytes.decode_float(8)
	var front_radius: float = bytes.decode_float(12)
	var rear_z: float = bytes.decode_float(16)
	var front_z: float = bytes.decode_float(20)

	var cursor := 28
	var body_g: Dictionary = _read_group(bytes, cursor)
	var after_body: int = body_g["cursor"]
	cursor = after_body
	var wheel_g: Dictionary = _read_group(bytes, cursor)
	if body_g.is_empty() or wheel_g.is_empty():
		return false

	var mats: Array = _materials(tint)
	var body_group := _bucket_group(body_g, mats)
	body_parent.add_child(body_group)

	var wheel_template: Array[MeshInstance3D] = _bucket_meshes(wheel_g, mats)
	for z in [rear_z, front_z]:
		var r: float = radius if z > 0.0 else front_radius
		for s in [-1.0, 1.0]:
			var steer_pivot := Node3D.new()
			steer_pivot.position = Vector3(s * offset, r, z)
			car_parent.add_child(steer_pivot)
			var spin_pivot := Node3D.new()
			steer_pivot.add_child(spin_pivot)
			for tmpl in wheel_template:
				var mm := MeshInstance3D.new()
				mm.mesh = tmpl.mesh
				mm.material_override = tmpl.material_override
				mm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
				spin_pivot.add_child(mm)
			spin_pivot.scale = Vector3(s, r / radius, s * r / radius)
			if z < 0.0:
				steer_pivots.append(steer_pivot)
			spin_pivots.append(spin_pivot)

	print("[car] model loaded: ", path, " offset=", offset, " r=", radius, "/", front_radius, " rear/front z=", rear_z, "/", front_z)
	return true


static func _read_group(bytes: PackedByteArray, cursor: int) -> Dictionary:
	# cursor is passed by value in GDScript, so the caller re-reads the
	# (updated) cursor through the returned dictionary instead.
	var n: int = bytes.decode_u32(cursor)
	var idx_count: int = bytes.decode_u32(cursor + 4)
	var verts_start := cursor + 8
	var pos := PackedFloat32Array()
	pos.resize(n * 3)
	var nor := PackedFloat32Array()
	nor.resize(n * 3)
	var fin := PackedInt32Array()
	fin.resize(n)
	for k in range(n):
		var base := verts_start + k * 16
		for j in range(3):
			pos[k * 3 + j] = bytes.decode_s16(base + j * 2) / 12000.0
			nor[k * 3 + j] = bytes.decode_s16(base + 6 + j * 2) / 32767.0
		fin[k] = bytes.decode_s16(base + 12)
	var idx_start := verts_start + n * 16
	var idx := PackedInt32Array()
	idx.resize(idx_count)
	for t in range(idx_count):
		idx[t] = bytes.decode_u32(idx_start + t * 4)
	return {"pos": pos, "nor": nor, "fin": fin, "idx": idx, "cursor": idx_start + idx_count * 4}


static func _bucket_meshes(g: Dictionary, mats: Array) -> Array[MeshInstance3D]:
	var pos: PackedFloat32Array = g["pos"]
	var nor: PackedFloat32Array = g["nor"]
	var fin: PackedInt32Array = g["fin"]
	var idx: PackedInt32Array = g["idx"]

	var tools: Dictionary = {}
	var t := 0
	while t + 2 < idx.size():
		var a: int = idx[t]
		var b: int = idx[t + 1]
		var c: int = idx[t + 2]
		var m: int = clampi(fin[a], 0, 20)
		var st: SurfaceTool = tools.get(m)
		if st == null:
			st = SurfaceTool.new()
			st.begin(Mesh.PRIMITIVE_TRIANGLES)
			tools[m] = st
		for vi in [a, b, c]:
			var v: int = vi
			st.set_normal(Vector3(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]))
			st.add_vertex(Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]))
		t += 3

	var meshes: Array[MeshInstance3D] = []
	for key in tools.keys():
		var mid: int = key
		var st2: SurfaceTool = tools[mid]
		var mi := MeshInstance3D.new()
		mi.mesh = st2.commit()
		mi.material_override = mats[mid] if mid < mats.size() else mats[3]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		meshes.append(mi)
	return meshes


static func _bucket_group(g: Dictionary, mats: Array) -> Node3D:
	var root := Node3D.new()
	root.name = "FleetBody"
	for mi in _bucket_meshes(g, mats):
		root.add_child(mi)
	return root


static func _std(c: Color, metallic: float, roughness: float, emission: Color = Color(0, 0, 0), emission_energy: float = 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.metallic = metallic
	m.roughness = roughness
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if emission_energy > 0.0:
		m.emission_enabled = true
		m.emission = emission
		m.emission_energy_multiplier = emission_energy
	return m


static func _materials(tint: Color) -> Array:
	# Index = finish id, colours from finishColor() in src/motor.js.
	return [
		_std(tint, 0.65, 0.38),                                                   # 0 paint
		_std(Color8(10, 20, 31), 0.85, 0.18),                                    # 1 glass
		_std(Color8(13, 17, 22), 0.4, 0.4),                                      # 2 dark trim
		_std(Color8(8, 9, 11), 0.1, 0.92),                                       # 3 matte black
		_std(Color8(154, 160, 168), 0.9, 0.35),                                  # 4 steel
		_std(Color8(214, 217, 222), 0.95, 0.25),                                 # 5 bright steel
		_std(Color8(42, 44, 48), 0.2, 0.85),                                     # 6 dark grey
		_std(Color8(143, 22, 32), 0.2, 0.3, Color8(90, 10, 16), 0.7),            # 7 tail dim
		_std(Color8(168, 18, 28), 0.2, 0.3, Color8(143, 13, 22), 1.0),           # 8 tail
		_std(Color8(168, 18, 28), 0.2, 0.3, Color8(143, 13, 22), 1.0),           # 9 tail
		_std(Color8(207, 224, 242), 0.3, 0.15, Color8(191, 217, 238), 0.9),      # 10 headlamp
		_std(Color8(232, 226, 212), 0.05, 0.8),                                  # 11 cream
		_std(Color8(10, 77, 181), 0.5, 0.5),                                     # 12 blue accent
		_std(Color8(242, 162, 24), 0.4, 0.5),                                    # 13 amber
		_std(Color8(20, 22, 26), 0.55, 0.42),                                    # 14 carbon
		_std(Color8(86, 93, 104), 0.9, 0.32),                                    # 15 rim
		_std(Color8(189, 20, 8), 0.5, 0.45),                                     # 16 caliper
		_std(Color8(110, 114, 120), 0.85, 0.4),                                  # 17 grey metal
		_std(Color8(46, 47, 50), 0.15, 0.9),                                     # 18 matte grey
		_std(Color8(13, 15, 18), 0.3, 0.7),                                      # 19 near black
		_std(Color8(153, 132, 109), 0.05, 0.85),                                 # 20 tan
	]
