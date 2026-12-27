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
	_emit(progress, "Fitting guardrails...")
	_build_guardrails(parent, road)
	_emit(progress, "Laying wet patches...")
	_build_puddles(parent, road)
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
	mat.roughness = 0.55 # wet sheen: sky reflections on damp asphalt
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



# ---------------------------------------------------------------- guardrails

func _build_guardrails(parent: Node3D, road) -> void:
	var rail_mesh := BoxMesh.new()
	rail_mesh.size = Vector3(0.06, 0.28, 4.05)
	var rail_xforms: Array[Transform3D] = []
	var post_xforms: Array[Transform3D] = []
	var s := 2.0
	while s < road.length - 2.0:
		var smp: Dictionary = road.sample_at(s)
		var center: Vector3 = smp["center"]
		var side: Vector3 = smp["side"]
		var heading: float = smp["heading"]
		var basis := Basis(Vector3.UP, -heading)
		for sign in [-1.0, 1.0]:
			var pos: Vector3 = center + side * (sign * 4.45)
			pos.y = road.elevation_at(s) + 0.62
			rail_xforms.append(Transform3D(basis, pos))
			if int(s) % 8 < 4:
				var ppos: Vector3 = center + side * (sign * 4.45)
				ppos.y = road.elevation_at(s) + 0.29
				post_xforms.append(Transform3D(Basis.IDENTITY, ppos))
		s += 4.0
	_scatter(parent, "Guardrails", rail_mesh, _mat(Color(0.62, 0.65, 0.68), 0.35, 0.85), rail_xforms, false)
	var post_mesh := BoxMesh.new()
	post_mesh.size = Vector3(0.12, 0.62, 0.12)
	_scatter(parent, "GuardrailPosts", post_mesh, _mat(Color(0.35, 0.36, 0.38), 0.6, 0.6), post_xforms, false)


func _build_puddles(parent: Node3D, road) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var disc := CylinderMesh.new()
	disc.top_radius = 1.0
	disc.bottom_radius = 1.0
	disc.height = 0.012
	disc.radial_segments = 20
	var xforms: Array[Transform3D] = []
	for i in range(52):
		var s: float = rng.randf_range(20.0, road.length - 20.0)
		var lat: float = rng.randf_range(-2.6, 2.6)
		var smp: Dictionary = road.sample_at(s)
		var pos: Vector3 = smp["center"] + smp["side"] * lat
		pos.y = road.elevation_at(s) + 0.045
		var ang: float = rng.randf_range(0.0, TAU)
		var sx: float = rng.randf_range(0.8, 2.6)
		var sz: float = rng.randf_range(0.8, 2.0)
		var basis := Basis(Vector3.UP, ang).scaled(Vector3(sx, 1.0, sz))
		xforms.append(Transform3D(basis, pos))
	var mat := _mat(Color(0.10, 0.13, 0.18), 0.08, 0.1)
	_scatter(parent, "Puddles", disc, mat, xforms, false)

# ---------------------------------------------------------------- village

func _fill_rect(img: Image, x0: int, y0: int, w: int, h: int, col: Color) -> void:
	var x1: int = mini(x0 + w, img.get_width())
	var y1: int = mini(y0 + h, img.get_height())
	for yy in range(maxi(y0, 0), y1):
		for xx in range(maxi(x0, 0), x1):
			img.set_pixel(xx, yy, col)


func _mat_tex(tex: Texture2D, roughness: float) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_texture = tex
	m.roughness = roughness
	m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	return m


func _noise_texture(size: int, base: Color, streaks: bool) -> ImageTexture:
	var img := Image.create(size, size, false, Image.FORMAT_RGB8)
	for y in range(size):
		for x in range(size):
			var n: float = _hash2(float(x) * 0.33, float(y) * 0.33)
			var col: Color = base * (0.84 + n * 0.28)
			if streaks and _hash2(float(x) * 2.1, 7.0) > 0.78:
				col = col * 0.82
			img.set_pixel(x, y, col)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _stone_texture() -> ImageTexture:
	var size := 96
	var img := Image.create(size, size, false, Image.FORMAT_RGB8)
	for y in range(size):
		var row: int = y / 9
		var joint_off: int = (row % 2) * 14
		for x in range(size):
			var col: Color
			if y % 9 == 0 or (x + joint_off) % 28 == 0:
				col = Color8(52, 48, 44)
			else:
				var block: int = (x + joint_off) / 28
				var shade: float = 0.45 + _hash2(float(block), float(row)) * 0.22
				col = Color(shade, shade * 0.98, shade * 0.93)
			img.set_pixel(x, y, col)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _roof_texture() -> ImageTexture:
	var size := 128
	var img := Image.create(size, size, false, Image.FORMAT_RGB8)
	for y in range(size):
		var row: int = y / 10
		var off: int = (row % 2) * 8
		for x in range(size):
			var block: int = (x + off) / 16
			var shade: float = 0.82 + _hash2(float(block), float(row)) * 0.32
			var col: Color = Color(0.60, 0.31, 0.19) * shade
			if y % 10 == 9:
				col = col * 0.55
			if (x + off) % 16 == 0:
				col = col * 0.75
			img.set_pixel(x, y, col)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _facade_texture(base: Color, floors: int, cols: int) -> ImageTexture:
	var size := 192
	var img := Image.create(size, size, false, Image.FORMAT_RGB8)
	for y in range(size):
		for x in range(size):
			var n: float = _hash2(float(x) * 0.3, float(y) * 0.3)
			img.set_pixel(x, y, base * (0.85 + n * 0.26))
	# stone band along the bottom
	for y in range(size - 34, size):
		var row: int = y / 9
		var joint_off: int = (row % 2) * 14
		for x in range(size):
			var col: Color
			if y % 9 == 0 or (x + joint_off) % 28 == 0:
				col = Color8(52, 48, 44)
			else:
				var block: int = (x + joint_off) / 28
				var shade: float = 0.42 + _hash2(float(block) + 3.0, float(row)) * 0.2
				col = Color(shade, shade * 0.98, shade * 0.93)
			img.set_pixel(x, y, col)
	# windows with shutters
	var win_w := 22
	var win_h := 34
	var top_area := size - 78
	var shutter := Color8(74, 52, 34)
	var frame := Color8(233, 231, 224)
	var glass := Color8(30, 40, 54)
	for f in range(floors):
		var wy: int = 14 + f * (top_area / maxi(floors, 1))
		for c in range(cols):
			var wx: int = 14 + c * ((size - 28) / maxi(cols, 1))
			_fill_rect(img, wx - 10, wy - 2, 8, win_h + 4, shutter)
			_fill_rect(img, wx + win_w + 2, wy - 2, 8, win_h + 4, shutter)
			_fill_rect(img, wx - 2, wy - 2, win_w + 4, win_h + 4, frame)
			_fill_rect(img, wx, wy, win_w, win_h, glass)
			_fill_rect(img, wx + 3, wy + 3, 5, win_h - 8, Color8(62, 78, 98))
			_fill_rect(img, wx + win_w / 2 - 1, wy, 2, win_h, frame)
			_fill_rect(img, wx, wy + win_h / 2 - 1, win_w, 2, frame)
			_fill_rect(img, wx - 3, wy + win_h + 2, win_w + 6, 4, Color8(150, 146, 138))
			if _hash2(float(f * 7 + 1), float(c * 13 + 2)) > 0.55:
				_fill_rect(img, wx - 2, wy + win_h - 5, win_w + 4, 6, Color8(74, 52, 34))
				var dx := 2
				while dx < win_w:
					_fill_rect(img, wx + dx, wy + win_h - 8, 3, 3, Color8(205, 70, 80))
					_fill_rect(img, wx + dx, wy + win_h - 7, 2, 2, Color8(226, 120, 130))
					dx += 6
	# arched door at the bottom centre
	var door_w := 28
	var door_x: int = size / 2 - door_w / 2
	var door_bottom := size - 34
	var door_top := door_bottom - 56
	var door_col := Color8(66, 42, 26)
	var cy: int = door_top + 14
	for yy in range(door_top, cy):
		var dy: float = float(yy - cy)
		var halfw: int = int(sqrt(maxf(0.0, 196.0 - dy * dy)))
		_fill_rect(img, size / 2 - halfw, yy, halfw * 2, 1, door_col)
	_fill_rect(img, door_x, cy, door_w, door_bottom - cy, door_col)
	_fill_rect(img, door_x - 3, door_top + 4, door_w + 6, 4, Color8(150, 146, 138))
	_fill_rect(img, door_x + door_w - 8, door_bottom - 26, 4, 4, Color8(210, 170, 60))
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _sign_arrow_texture() -> ImageTexture:
	var img := Image.create(128, 64, false, Image.FORMAT_RGB8)
	var blue := Color8(14, 56, 138)
	var white := Color8(240, 242, 244)
	for y in range(64):
		for x in range(128):
			img.set_pixel(x, y, blue)
	_fill_rect(img, 3, 3, 122, 3, white)
	_fill_rect(img, 3, 58, 122, 3, white)
	_fill_rect(img, 3, 3, 3, 58, white)
	_fill_rect(img, 122, 3, 3, 58, white)
	_fill_rect(img, 16, 27, 62, 10, white)
	for yy in range(13, 51):
		var t: float = absf(float(yy) - 32.0) / 19.0
		var x_end: int = 106 - int(t * 28.0)
		if x_end > 78:
			_fill_rect(img, 78, yy, x_end - 78, 1, white)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _speed_sign_texture() -> ImageTexture:
	var img := Image.create(128, 128, false, Image.FORMAT_RGB8)
	for y in range(128):
		for x in range(128):
			var dx: float = float(x - 64)
			var dy: float = float(y - 64)
			var d: float = sqrt(dx * dx + dy * dy)
			var col: Color
			if d < 50.0:
				col = Color8(244, 244, 240)
			elif d < 62.0:
				col = Color8(198, 32, 32)
			else:
				col = Color8(40, 40, 44)
			img.set_pixel(x, y, col)
	var d3 := ["01110", "10001", "00010", "00110", "00001", "10001", "01110"]
	var d0 := ["01110", "10001", "10011", "10101", "11001", "10001", "01110"]
	var ink := Color8(20, 20, 22)
	for pat_i in range(2):
		var pat: Array = d3 if pat_i == 0 else d0
		var x0: int = 40 if pat_i == 0 else 68
		for r in range(7):
			var row_str: String = pat[r]
			for c in range(5):
				if row_str[c] == "1":
					_fill_rect(img, x0 + c * 4, 38 + r * 4, 4, 4, ink)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)


func _build_village(parent: Node3D, road) -> void:
	var root := Node3D.new()
	root.name = "VillageV2"
	parent.add_child(root)

	var combos: Array = [
		[Color8(224, 178, 92), 3, 3],
		[Color8(232, 222, 198), 2, 3],
		[Color8(216, 150, 128), 3, 2],
		[Color8(196, 138, 96), 2, 2],
	]
	var plaster_mats: Array = []
	var facade_mats: Array = []
	for combo in combos:
		var base_col: Color = combo[0]
		var fl: int = combo[1]
		var cl: int = combo[2]
		plaster_mats.append(_mat_tex(_noise_texture(96, base_col, true), 0.95))
		facade_mats.append(_mat_tex(_facade_texture(base_col, fl, cl), 0.95))
	var stone_mat := _mat_tex(_stone_texture(), 1.0)
	var roof_mat := _mat_tex(_roof_texture(), 0.9)
	var dark_mat := _mat(Color(0.16, 0.13, 0.10), 0.8)

	var rng := RandomNumberGenerator.new()
	rng.seed = 77
	var spots: Array = []
	var s_val := 1045.0
	var side_sign := -1.0
	while s_val < 1420.0:
		var ss: float = s_val + rng.randf_range(-8.0, 8.0)
		var ll: float = side_sign * rng.randf_range(10.5, 14.5)
		spots.append([ss, ll])
		s_val += rng.randf_range(38.0, 58.0)
		side_sign = -side_sign

	for idx in range(spots.size()):
		var spot: Array = spots[idx]
		var hs: float = spot[0]
		var hlat: float = spot[1]
		var combo_idx: int = idx % 4
		var floors_now: int = combos[combo_idx][1]
		var wdt: float = rng.randf_range(6.0, 9.0)
		var dep: float = rng.randf_range(5.0, 6.5)
		var hgt: float = float(floors_now) * 2.9 + 0.7

		var house := Node3D.new()
		var smp: Dictionary = road.sample_at(hs)
		var pos: Vector3 = smp["center"] + smp["side"] * hlat
		pos.y = road.terrain_height(hs, hlat)
		house.position = pos
		house.rotation.y = -float(smp["heading"]) + (0.0 if hlat < 0.0 else PI)
		root.add_child(house)

		var walls := MeshInstance3D.new()
		var wall_mesh := BoxMesh.new()
		wall_mesh.size = Vector3(wdt, hgt, dep)
		walls.mesh = wall_mesh
		walls.material_override = plaster_mats[combo_idx]
		walls.position = Vector3(0.0, hgt * 0.5, 0.0)
		house.add_child(walls)

		var base_mi := MeshInstance3D.new()
		var base_mesh := BoxMesh.new()
		base_mesh.size = Vector3(wdt + 0.18, 1.15, dep + 0.18)
		base_mi.mesh = base_mesh
		base_mi.material_override = stone_mat
		base_mi.position = Vector3(0.0, 0.57, 0.0)
		house.add_child(base_mi)

		var facade := MeshInstance3D.new()
		var facade_mesh := BoxMesh.new()
		facade_mesh.size = Vector3(wdt * 0.97, hgt * 0.96, 0.10)
		facade.mesh = facade_mesh
		facade.material_override = facade_mats[combo_idx]
		facade.position = Vector3(0.0, hgt * 0.5 + 0.08, dep * 0.5 + 0.04)
		house.add_child(facade)

		for sgn in [-1.0, 1.0]:
			var slab := MeshInstance3D.new()
			var slab_mesh := BoxMesh.new()
			slab_mesh.size = Vector3(wdt * 0.62, 0.14, dep + 0.8)
			slab.mesh = slab_mesh
			slab.material_override = roof_mat
			slab.position = Vector3(sgn * wdt * 0.26, hgt + 0.82, 0.0)
			slab.rotation.z = -sgn * 0.62
			house.add_child(slab)

		var chimney := MeshInstance3D.new()
		var ch_mesh := BoxMesh.new()
		ch_mesh.size = Vector3(0.55, 1.25, 0.55)
		chimney.mesh = ch_mesh
		chimney.material_override = stone_mat
		chimney.position = Vector3(wdt * 0.22, hgt + 1.15, dep * 0.2)
		house.add_child(chimney)

		if idx % 2 == 0:
			var balc_x: float = -wdt * 0.18
			var balc_z: float = dep * 0.5 + 0.45
			var balc := MeshInstance3D.new()
			var balc_mesh := BoxMesh.new()
			balc_mesh.size = Vector3(2.3, 0.12, 0.85)
			balc.mesh = balc_mesh
			balc.material_override = stone_mat
			balc.position = Vector3(balc_x, 3.1, balc_z)
			house.add_child(balc)
			var rail_top := MeshInstance3D.new()
			var rail_mesh := BoxMesh.new()
			rail_mesh.size = Vector3(2.3, 0.05, 0.05)
			rail_top.mesh = rail_mesh
			rail_top.material_override = dark_mat
			rail_top.position = Vector3(balc_x, 3.95, balc_z + 0.4)
			house.add_child(rail_top)
			for bx in [-1.05, -0.35, 0.35, 1.05]:
				var bar := MeshInstance3D.new()
				var bar_mesh := BoxMesh.new()
				bar_mesh.size = Vector3(0.045, 0.8, 0.045)
				bar.mesh = bar_mesh
				bar.material_override = dark_mat
				bar.position = Vector3(balc_x + bx, 3.52, balc_z + 0.4)
				house.add_child(bar)

	_build_village_signs(root, road)
	_build_village_lamps(root, road)


func _build_village_signs(parent: Node3D, road) -> void:
	var arrow_mat := _mat_tex(_sign_arrow_texture(), 0.6)
	var speed_mat := _mat_tex(_speed_sign_texture(), 0.6)
	var post_mat := _mat(Color(0.30, 0.31, 0.33), 0.5, 0.7)

	# Blue direction sign at the village exit
	var smp1: Dictionary = road.sample_at(1445.0)
	var g1 := Node3D.new()
	var p1: Vector3 = smp1["center"] + smp1["side"] * -5.4
	p1.y = road.terrain_height(1445.0, -5.4)
	g1.position = p1
	g1.rotation.y = -float(smp1["heading"])
	parent.add_child(g1)
	var post1 := MeshInstance3D.new()
	var post1_mesh := CylinderMesh.new()
	post1_mesh.top_radius = 0.045
	post1_mesh.bottom_radius = 0.045
	post1_mesh.height = 1.8
	post1.mesh = post1_mesh
	post1.material_override = post_mat
	post1.position = Vector3(0.0, 0.9, 0.0)
	g1.add_child(post1)
	var panel := MeshInstance3D.new()
	var panel_mesh := BoxMesh.new()
	panel_mesh.size = Vector3(1.5, 0.66, 0.06)
	panel.mesh = panel_mesh
	panel.material_override = arrow_mat
	panel.position = Vector3(0.0, 1.85, 0.0)
	g1.add_child(panel)

	# Round speed sign at the village entry
	var smp2: Dictionary = road.sample_at(1028.0)
	var g2 := Node3D.new()
	var p2: Vector3 = smp2["center"] + smp2["side"] * 5.4
	p2.y = road.terrain_height(1028.0, 5.4)
	g2.position = p2
	g2.rotation.y = -float(smp2["heading"])
	parent.add_child(g2)
	var post2 := MeshInstance3D.new()
	var post2_mesh := CylinderMesh.new()
	post2_mesh.top_radius = 0.045
	post2_mesh.bottom_radius = 0.045
	post2_mesh.height = 1.7
	post2.mesh = post2_mesh
	post2.material_override = post_mat
	post2.position = Vector3(0.0, 0.85, 0.0)
	g2.add_child(post2)
	var disc := MeshInstance3D.new()
	var disc_mesh := CylinderMesh.new()
	disc_mesh.top_radius = 0.38
	disc_mesh.bottom_radius = 0.38
	disc_mesh.height = 0.05
	disc_mesh.radial_segments = 24
	disc.mesh = disc_mesh
	disc.material_override = speed_mat
	disc.position = Vector3(0.0, 1.72, 0.0)
	disc.rotation.x = PI / 2.0
	g2.add_child(disc)


func _build_village_lamps(parent: Node3D, road) -> void:
	var pole_mat := _mat(Color(0.16, 0.17, 0.18), 0.5, 0.7)
	var bulb_mat := StandardMaterial3D.new()
	bulb_mat.albedo_color = Color(1.0, 0.85, 0.55)
	bulb_mat.emission_enabled = true
	bulb_mat.emission = Color(1.0, 0.78, 0.42)
	bulb_mat.emission_energy_multiplier = 1.4
	var ls := 1075.0
	var lsign := 1.0
	while ls < 1410.0:
		var smp: Dictionary = road.sample_at(ls)
		var pos: Vector3 = smp["center"] + smp["side"] * (lsign * 5.9)
		pos.y = road.terrain_height(ls, lsign * 5.9)
		var lamp := Node3D.new()
		lamp.position = pos
		parent.add_child(lamp)
		var pole := MeshInstance3D.new()
		var pole_mesh := CylinderMesh.new()
		pole_mesh.top_radius = 0.04
		pole_mesh.bottom_radius = 0.055
		pole_mesh.height = 3.4
		pole.mesh = pole_mesh
		pole.material_override = pole_mat
		pole.position = Vector3(0.0, 1.7, 0.0)
		lamp.add_child(pole)
		var globe := MeshInstance3D.new()
		var globe_mesh := SphereMesh.new()
		globe_mesh.radius = 0.11
		globe_mesh.height = 0.22
		globe_mesh.radial_segments = 12
		globe_mesh.rings = 8
		globe.mesh = globe_mesh
		globe.material_override = bulb_mat
		globe.position = Vector3(0.0, 3.52, 0.0)
		globe.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		lamp.add_child(globe)
		var cap := MeshInstance3D.new()
		var cap_mesh := CylinderMesh.new()
		cap_mesh.top_radius = 0.02
		cap_mesh.bottom_radius = 0.17
		cap_mesh.height = 0.12
		cap.mesh = cap_mesh
		cap.material_override = pole_mat
		cap.position = Vector3(0.0, 3.70, 0.0)
		lamp.add_child(cap)
		ls += 56.0
		lsign = -lsign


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
