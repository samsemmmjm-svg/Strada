extends RefCounted
## Builds all static geometry for the segment: terrain ribbon, road
## ribbon, instanced scatter (trees / rocks / marker posts), one small
## village and far mountain silhouettes.
##
## Perf notes (the point of this prototype):
## - Terrain is one mesh (~7k tris), road is one mesh (~2.4k tris).
## - Trees/rocks/posts are MultiMesh instances: 1 draw call each.
## - Materials use vertex colours; the only texture is a 128px
##   procedural asphalt tile generated at boot.
## - No per-frame allocations in the hot path.

const TERRAIN_LATS: Array[float] = [
	-90.0, -70.0, -52.0, -38.0, -27.0, -18.0, -12.0, -7.5, -4.5, 0.0,
	4.5, 7.5, 12.0, 18.0, 27.0, 38.0, 52.0, 70.0, 90.0,
]
const TREE_COUNT := 1400
const ROCK_COUNT := 260


func build(parent: Node3D, road, progress: Callable = Callable()) -> Dictionary:
	var stats := {}
	_emit(progress, "Building terrain...")
	stats["terrain_tris"] = _build_terrain(parent, road)
	_emit(progress, "Building road...")
	stats["road_tris"] = _build_road(parent, road)
	_emit(progress, "Planting trees...")
	var trees := _build_trees(parent, road)
	stats["trees"] = trees
	stats["tree_count"] = TREE_COUNT
	_emit(progress, "Scattering rocks and posts...")
	stats["rocks"] = _build_rocks(parent, road)
	_build_posts(parent, road)
	_emit(progress, "Building village...")
	_build_village(parent, road)
	_emit(progress, "Raising mountains...")
	_build_mountains(parent, road)
	_emit(progress, "World built")
	return stats


func _emit(progress: Callable, msg: String) -> void:
	if progress.is_valid():
		progress.call(msg)


# ---------------------------------------------------------------- helpers

func _hash2(a: float, b: float) -> float:
	var v := sin(a * 12.9898 + b * 78.233) * 43758.5453
	return v - floor(v)


func _mat(color: Color, roughness := 0.95, metallic := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = roughness
	m.metallic = metallic
	return m


func _add_tri(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, col: Color) -> void:
	var n := (b - a).cross(c - a)
	if n.length_squared() < 0.000001:
		return
	n = n.normalized()
	for v in [a, b, c]:
		st.set_normal(n)
		st.set_color(col)
		st.add_vertex(v)


func _ring(radius: float, y: float, idx: int, sides: int) -> Vector3:
	var ang := TAU * float(idx % sides) / float(sides)
	return Vector3(cos(ang) * radius, y, sin(ang) * radius)


## Side wall of a prism/cone between two rings. Winding chosen so the
## cross-product normal points outward.
func _add_side_quad(st: SurfaceTool, b1: Vector3, b2: Vector3, t1: Vector3, t2: Vector3, col: Color) -> void:
	_add_tri(st, b1, t1, t2, col)
	_add_tri(st, b1, t2, b2, col)


func _add_cone(st: SurfaceTool, base_y: float, base_r: float, apex_y: float, sides: int, col: Color) -> void:
	var apex := Vector3(0.0, apex_y, 0.0)
	for i in range(sides):
		var b1 := _ring(base_r, base_y, i, sides)
		var b2 := _ring(base_r, base_y, i + 1, sides)
		_add_tri(st, b1, apex, b2, col)


func _add_prism(st: SurfaceTool, y0: float, r0: float, y1: float, r1: float, sides: int, col: Color) -> void:
	for i in range(sides):
		var b1 := _ring(r0, y0, i, sides)
		var b2 := _ring(r0, y0, i + 1, sides)
		var t1 := _ring(r1, y1, i, sides)
		var t2 := _ring(r1, y1, i + 1, sides)
		_add_side_quad(st, b1, b2, t1, t2, col)


func _vertex_color_material() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 1.0
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	return m


# ---------------------------------------------------------------- terrain

func _terrain_color(s: float, lat: float, y: float, base: float) -> Color:
	var a := absf(lat)
	var n := _hash2(s * 0.05, lat * 0.11)
	var grass := Color(0.30, 0.47, 0.21).lerp(Color(0.55, 0.52, 0.28), smoothstep(0.55, 0.8, n))
	var forest := Color(0.20, 0.38, 0.20)
	grass = grass.lerp(forest, smoothstep(0.35, 0.6, _hash2(s * 0.013 + 9.0, lat * 0.03)) * 0.7)
	var col := grass
	# Gravel shoulder just off the asphalt.
	var gravel := Color(0.55, 0.50, 0.42).lerp(Color(0.45, 0.42, 0.36), n)
	col = col.lerp(gravel, 1.0 - smoothstep(4.5, 8.5, a))
	# Rock once the hillside rises or gets far out.
	var rock := Color(0.46, 0.45, 0.43).lerp(Color(0.58, 0.55, 0.50), n)
	col = col.lerp(rock, smoothstep(12.0, 26.0, y - base) * 0.85)
	col = col.lerp(rock, smoothstep(38.0, 75.0, a) * 0.55)
	# Snow on the high far ridges.
	col = col.lerp(Color(0.93, 0.95, 0.98), smoothstep(145.0, 176.0, y))
	return col


func _build_terrain(parent: Node3D, road) -> int:
	var rows := 201 # every 12 m
	var cols := TERRAIN_LATS.size()
	var positions: Array = []
	var colors: Array = []
	for i in range(rows):
		var s := float(i) * 12.0
		var smp: Dictionary = road.sample_at(s)
		var center: Vector3 = smp["center"]
		var side: Vector3 = smp["side"]
		var base: float = road.elevation_at(s)
		var row_pos: Array[Vector3] = []
		var row_col: Array[Color] = []
		for lat in TERRAIN_LATS:
			var y: float = road.terrain_height(s, lat)
			row_pos.append(center + side * lat + Vector3(0.0, y - center.y, 0.0))
			row_col.append(_terrain_color(s, lat, y, base))
		positions.append(row_pos)
		colors.append(row_col)

	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tris := 0
	for i in range(rows - 1):
		for j in range(cols - 1):
			var a: Vector3 = positions[i][j]
			var b: Vector3 = positions[i][j + 1]
			var c: Vector3 = positions[i + 1][j]
			var d: Vector3 = positions[i + 1][j + 1]
			_add_tri(st, a, b, c, colors[i][j])
			_add_tri(st, b, d, c, colors[i][j + 1])
			tris += 2
	var mesh := st.commit()
	var mi := MeshInstance3D.new()
	mi.name = "Terrain"
	mi.mesh = mesh
	mi.material_override = _vertex_color_material()
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return tris


# ---------------------------------------------------------------- road

func _asphalt_texture() -> ImageTexture:
	var size := 128
	var img := Image.create(size, size, false, Image.FORMAT_RGB8)
	for y in range(size):
		for x in range(size):
			var n := _hash2(float(x) * 0.7, float(y) * 0.7)
			var g := 0.24 + n * 0.055
			var col := Color(g, g, g * 1.02)
			# Wheel-polished darker bands.
			if (x > 26 and x < 46) or (x > 82 and x < 102):
				col = col * 0.85
			# Edge lines.
			if (x >= 7 and x <= 10) or (x >= 117 and x <= 120):
				col = Color(0.78, 0.78, 0.74) * (0.8 + n * 0.3)
			# Centre dash (2.5 m dash per 10 m tile).
			if x >= 61 and x <= 66 and (y % 32) < 8:
				col = Color(0.85, 0.72, 0.28)
			img.set_pixel(x, y, col)
	return ImageTexture.create_from_image(img)


func _build_road(parent: Node3D, road) -> int:
	var rows: int = road.sample_count
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var tris := 0
	var prev_l := Vector3.ZERO
	var prev_r := Vector3.ZERO
	var prev_s := 0.0
	for i in range(rows):
		var smp: Dictionary = road.sample_at(float(i) * road.sample_step)
		var center: Vector3 = smp["center"]
		var side: Vector3 = smp["side"]
		var half: float = road.road_half_width
		var l: Vector3 = center - side * half + Vector3(0.0, 0.03, 0.0)
		var r: Vector3 = center + side * half + Vector3(0.0, 0.03, 0.0)
		if i > 0:
			var s_here: float = float(i) * road.sample_step
			# left_i, right_i, left_next... triangles (a,b,c),(b,d,c)
			# with a=prev_l, b=prev_r, c=l, d=r gives up normals.
			_quad_uv(st, prev_l, prev_r, l, r, prev_s, s_here)
			tris += 2
		prev_l = l
		prev_r = r
		prev_s = float(i) * road.sample_step
	var mesh := st.commit()
	var mat := StandardMaterial3D.new()
	mat.albedo_texture = _asphalt_texture()
	mat.roughness = 0.96
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	var mi := MeshInstance3D.new()
	mi.name = "Road"
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return tris


func _quad_uv(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3, s0: float, s1: float) -> void:
	# a=(prev,left) b=(prev,right) c=(next,left) d=(next,right)
	var n1 := (b - a).cross(c - a)
	if n1.length_squared() < 0.000001:
		return
	n1 = n1.normalized()
	var n2 := (d - b).cross(c - b)
	if n2.length_squared() < 0.000001:
		return
	n2 = n2.normalized()
	var tile := 10.0
	var verts := [
		[a, n1, Vector2(0.0, s0 / tile)], [b, n1, Vector2(1.0, s0 / tile)], [c, n1, Vector2(0.0, s1 / tile)],
		[b, n2, Vector2(1.0, s0 / tile)], [d, n2, Vector2(1.0, s1 / tile)], [c, n2, Vector2(0.0, s1 / tile)],
	]
	for entry in verts:
		st.set_normal(entry[1])
		st.set_uv(entry[2])
		st.add_vertex(entry[0])


# ---------------------------------------------------------------- scatter

func _tree_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	_add_prism(st, 0.0, 0.16, 1.3, 0.11, 5, Color(0.35, 0.24, 0.15))
	_add_cone(st, 0.9, 1.05, 2.7, 7, Color(0.16, 0.34, 0.17))
	_add_cone(st, 2.0, 0.72, 3.6, 7, Color(0.20, 0.42, 0.20))
	return st.commit()


func _rock_mesh() -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var radii := [1.0, 0.75, 1.1, 0.82, 0.95]
	var eq: Array[Vector3] = []
	for i in range(5):
		var ang := TAU * float(i) / 5.0
		eq.append(Vector3(cos(ang) * radii[i], 0.0, sin(ang) * radii[i]))
	var top := Vector3(0.15, 0.75, 0.1)
	var bottom := Vector3(-0.1, -0.45, 0.0)
	var col := Color(0.50, 0.49, 0.46)
	for i in range(5):
		var a: Vector3 = eq[i]
		var b: Vector3 = eq[(i + 1) % 5]
		_add_tri(st, a, top, b, col)
		_add_tri(st, a, b, bottom, col.darkened(0.15))
	return st.commit()


func _scatter(parent: Node3D, mesh_name: String, mesh: Mesh, mat: Material, transforms: Array, shadow: bool) -> MultiMeshInstance3D:
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = transforms.size()
	for i in range(transforms.size()):
		mm.set_instance_transform(i, transforms[i])
	var mmi := MultiMeshInstance3D.new()
	mmi.name = mesh_name
	mmi.multimesh = mm
	mmi.material_override = mat
	if not shadow:
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mmi)
	return mmi


func _build_trees(parent: Node3D, road) -> MultiMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = 2026
	var transforms: Array[Transform3D] = []
	var guard := 0
	while transforms.size() < TREE_COUNT and guard < TREE_COUNT * 6:
		guard += 1
		var s: float = rng.randf_range(15.0, road.length - 15.0)
		var sign := 1.0 if rng.randf() < 0.5 else -1.0
		var lat := sign * (8.0 + pow(rng.randf(), 1.5) * 75.0)
		var smp: Dictionary = road.sample_at(s)
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		pos.y = road.terrain_height(s, lat) - 0.15
		var sc := rng.randf_range(0.9, 1.9)
		var basis := Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(sc, sc * rng.randf_range(0.9, 1.25), sc))
		transforms.append(Transform3D(basis, pos))
	var mmi := _scatter(parent, "Trees", _tree_mesh(), _vertex_color_material(), transforms, false)
	return mmi.multimesh


func _build_rocks(parent: Node3D, road) -> MultiMesh:
	var rng := RandomNumberGenerator.new()
	rng.seed = 777
	var transforms: Array[Transform3D] = []
	for i in range(ROCK_COUNT):
		var s: float = rng.randf_range(10.0, road.length - 10.0)
		var sign := 1.0 if rng.randf() < 0.5 else -1.0
		var lat := sign * rng.randf_range(5.5, 70.0)
		var smp: Dictionary = road.sample_at(s)
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		var sc := rng.randf_range(0.5, 2.2)
		pos.y = road.terrain_height(s, lat) - 0.3 * sc
		var basis := Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(sc, sc * 0.8, sc))
		transforms.append(Transform3D(basis, pos))
	var mmi := _scatter(parent, "Rocks", _rock_mesh(), _vertex_color_material(), transforms, false)
	return mmi.multimesh


func _build_posts(parent: Node3D, road) -> void:
	var transforms: Array[Transform3D] = []
	var tip_transforms: Array[Transform3D] = []
	var s := 8.0
	var toggle := 1.0
	while s < road.length - 8.0:
		var lat := toggle * 4.3
		var smp: Dictionary = road.sample_at(s)
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		pos.y = road.terrain_height(s, lat)
		transforms.append(Transform3D(Basis.IDENTITY, pos + Vector3(0.0, 0.5, 0.0)))
		tip_transforms.append(Transform3D(Basis.IDENTITY, pos + Vector3(0.0, 1.02, 0.0)))
		s += 16.0
		toggle = -toggle
	var post_mesh := BoxMesh.new()
	post_mesh.size = Vector3(0.14, 1.0, 0.14)
	_scatter(parent, "Posts", post_mesh, _mat(Color(0.9, 0.9, 0.88), 0.7), transforms, false)
	var tip_mesh := BoxMesh.new()
	tip_mesh.size = Vector3(0.16, 0.2, 0.16)
	_scatter(parent, "PostTips", tip_mesh, _mat(Color(0.85, 0.16, 0.1), 0.6), tip_transforms, false)


# ---------------------------------------------------------------- village

func _build_village(parent: Node3D, road) -> void:
	var root := Node3D.new()
	root.name = "Village"
	parent.add_child(root)
	var wall_colors := [
		Color(0.88, 0.82, 0.70), Color(0.82, 0.62, 0.42), Color(0.90, 0.86, 0.78),
		Color(0.78, 0.58, 0.40), Color(0.86, 0.78, 0.64), Color(0.80, 0.66, 0.50),
		Color(0.88, 0.80, 0.68),
	]
	var spots := [
		[1120.0, -11.0], [1165.0, -13.5], [1210.0, -11.5], [1255.0, -14.0],
		[1145.0, 12.0], [1200.0, 13.5], [1260.0, 11.5],
	]
	var roof_mat := _mat(Color(0.42, 0.26, 0.16), 0.95)
	for idx in range(spots.size()):
		var s: float = spots[idx][0]
		var lat: float = spots[idx][1]
		var house := Node3D.new()
		var smp: Dictionary = road.sample_at(s)
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		pos.y = road.terrain_height(s, lat)
		house.position = pos
		house.rotation.y = -float(smp["heading"]) + (0.0 if lat < 0.0 else PI)
		root.add_child(house)
		var walls := MeshInstance3D.new()
		var wall_mesh := BoxMesh.new()
		wall_mesh.size = Vector3(5.0, 3.0, 4.0)
		walls.mesh = wall_mesh
		walls.material_override = _mat(wall_colors[idx % wall_colors.size()], 0.95)
		walls.position = Vector3(0.0, 1.5, 0.0)
		house.add_child(walls)
		for side_sign in [-1.0, 1.0]:
			var slab := MeshInstance3D.new()
			var slab_mesh := BoxMesh.new()
			slab_mesh.size = Vector3(3.3, 0.12, 4.6)
			slab.mesh = slab_mesh
			slab.material_override = roof_mat
			slab.position = Vector3(side_sign * 1.35, 3.55, 0.0)
			slab.rotation.z = -side_sign * 0.62
			house.add_child(slab)
		var chimney := MeshInstance3D.new()
		var ch_mesh := BoxMesh.new()
		ch_mesh.size = Vector3(0.5, 1.1, 0.5)
		chimney.mesh = ch_mesh
		chimney.material_override = _mat(Color(0.55, 0.45, 0.38), 1.0)
		chimney.position = Vector3(1.2, 4.2, 0.8)
		house.add_child(chimney)
		# Warm windows facing the road (local +Z after yaw choice).
		var win_mat := StandardMaterial3D.new()
		win_mat.albedo_color = Color(1.0, 0.8, 0.45)
		win_mat.emission_enabled = true
		win_mat.emission = Color(1.0, 0.75, 0.4)
		win_mat.emission_energy_multiplier = 1.6
		for wx in [-1.3, 1.3]:
			var win := MeshInstance3D.new()
			var win_mesh := BoxMesh.new()
			win_mesh.size = Vector3(0.9, 1.0, 0.06)
			win.mesh = win_mesh
			win.material_override = win_mat
			win.position = Vector3(wx, 1.6, 2.02)
			win.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			house.add_child(win)


# ---------------------------------------------------------------- mountains

func _build_mountains(parent: Node3D, road) -> void:
	var root := Node3D.new()
	root.name = "Mountains"
	parent.add_child(root)
	var rock_mat := _mat(Color(0.42, 0.44, 0.47), 1.0)
	var snow_mat := _mat(Color(0.93, 0.95, 0.98), 0.9)
	var rng := RandomNumberGenerator.new()
	rng.seed = 41
	for i in range(9):
		var s := 120.0 + float(i) * 270.0 + rng.randf_range(-40.0, 40.0)
		var lat := (170.0 + rng.randf_range(0.0, 80.0)) * (1.0 if i % 2 == 0 else -1.0)
		var smp: Dictionary = road.sample_at(clampf(s, 0.0, road.length))
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		var height := rng.randf_range(90.0, 150.0)
		var radius := rng.randf_range(55.0, 95.0)
		pos.y = road.elevation_at(s) + height * 0.32
		var cone := MeshInstance3D.new()
		var cone_mesh := CylinderMesh.new()
		cone_mesh.top_radius = 2.0
		cone_mesh.bottom_radius = radius
		cone_mesh.height = height
		cone_mesh.radial_segments = 7
		cone.mesh = cone_mesh
		cone.material_override = rock_mat
		cone.position = pos
		cone.rotation.y = rng.randf_range(0.0, TAU)
		cone.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(cone)
		var cap := MeshInstance3D.new()
		var cap_mesh := CylinderMesh.new()
		cap_mesh.top_radius = 2.0
		cap_mesh.bottom_radius = radius * 0.34
		cap_mesh.height = height * 0.32
		cap_mesh.radial_segments = 7
		cap.mesh = cap_mesh
		cap.material_override = snow_mat
		cap.position = pos + Vector3(0.0, height * 0.34, 0.0)
		cap.rotation.y = cone.rotation.y
		cap.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(cap)
