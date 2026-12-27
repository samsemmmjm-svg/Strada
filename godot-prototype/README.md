# Strada — نموذج Godot الأصلي (Native Prototype)

تجربة صغيرة باش نجاوبو على السؤال: **واش إلا درنا Strada في محرك أصلي غادي تولّي خفيفة على Galaxy A21s؟**
خدينا مقطع واحد جبلي من الطريق (2.4km، صعود ~113m، منعطفات، قرية صغيرة) وبنيناه في **Godot 4.3** بـ renderer خفيف **Compatibility** (OpenGL ES)، بلا متصفح وبلا JavaScript.

## جرّب الـAPK (على الهاتف)

كل push فيه تغيير على `godot-prototype/` كيشغّل GitHub Actions (`.github/workflows/godot-apk.yml`) اللي كيبني APK ويحطو في **Release** جديدة `godot-prototype-<عدد>`:

1. حمّل `StradaPrototype.apk` من آخر Release.
2. اسمح بالتثبيت من مصادر غير معروفة ملي يطلبها النظام.
3. ثبّت وشغّل.

أو من صفحة الـActions: artifact باسم `StradaPrototype-Android` (zip فيه الـAPK).

## التحكم

- **اللمس:** أزرار `<` `>` / `GAS` / `BRAKE` أسفل الشاشة.
- **الكيبورد:** WASD أو الأسهم، و`R` باش تعاود من البداية.
- السيارة كتتبع الطريق بالباراميتر (arc length + lateral) بحال نسخة الويب — بلا physics bodies وبلا raycasts.

## أوضاع الجودة (أزرار Low / Auto / High فوق)

| الوضع | Render scale | الظلال | الأشجار | مصباح أمامي |
|---|---|---|---|---|
| **Low** | 0.65 | off | 35% | off |
| **Auto** | 0.85 → كينقص تلقائياً إلا بقى FPS تحت 26 | off | 65% | off |
| **High** | 1.0 | on (4 splits, 140m) | 100% | on (SpotLight) |

الـHUD فوق يسار كيري FPS وعدد الـdraw calls والتريأنغل والذاكرة. **الرقم اللي كنقلبو عليه هو FPS في Low على A21s.**

## علاش هاد التجربة ممكن تكون أخف من المتصفح؟

- ماكاينش طبقة متصفح: المحرك كيتكلم مع GPU نيشان، والـdraw calls قليلة (Terrain ميش واحد، Road ميش واحد، الأشجار/الصخور/الأعمدة كل وحدة MultiMesh = draw call واحد).
- الـMultiMesh كيخلي 1400 شجرة في draw call واحد.
- التكستور الوحيد هو بلاطة أسفلت 128px متولدة بالكود — ماكاين حتى صورة كبيرة.
- السيارة والكاميرا حسابات رياضية خفيفة، حتى الفيزياء ما كايناش.

ولكن المحرك بوحده ما كافيش: التحسينات الحقيقية اللي خاصها تكمل ملي ننقلو اللعبة كاملة هي chunk streaming (تحميل/تفريغ أجزاء الطريق)، LOD، وASTC textures. هاد النموذج كيثبت الأساس.

## تحديث v2 (السيارة والخريطة)

- **السيارة الرئيسية: Falco R** من أسطول المشروع السابق — نفس ملفات `.car` والـfinish tags ديال الويب، مترجمة لـGodot بواسطة `scripts/car_model.gd` (نفس الـparser ديال `vehicleData`). اخترنا النسخة **lite** (حوالي 9.4k مثلث) باش يبقى الأداء خفيف، والصبغ **Riviera blue** بحال التصورات. إلا فشل التحميل، اللعبة كترجع تلقائياً للسيارة الصندوقية القديمة.
- **القرية v2:** بيوت إيطالية متعددة الطوابق بواجهات مرسومة إجرائياً (نوافذ بمصاريع، باب مقوس، بلاط حجري)، أسطح قرميد، شرفات، علامات طريق (سهم أزرق وحد سرعة 30) ومصابيح شارع متوهجة.
- **الطريق:** حواجز معدنية على طول المقطع، بقع مائية عاكسة للسماء، وأسفلت مبلول بلمعة خفيفة.
- **الضباب:** مخفف بزاف (`fog_density 0.0011`) باش القمم والبحيرة يبانو.

## البناء محلياً (PC)

1. ثبّت Godot **4.3** (نفس الإصدار ديال الـCI).
2. افتح `godot-prototype/project.godot` بالمحرر.
3. من القائمة: **Editor ▸ Manage Export Templates ▸ Download and Install**.
4. لأندرويد خاص Android SDK + JDK 17 مضبوطين في **Editor Settings ▸ Export ▸ Android** (إلا بغيتي غير تلعب على PC، تجاوز هاد الخطوة).
5. **Project ▸ Export ▸ Android ▸ Export Project** — الـpreset موجود في `export_presets.cfg` (arm64-v8a، package `com.strada.prototype`).

لتجربة الـdemo بلا لعب (كيستعملو الـCI للتحقق):

```sh
godot --headless --path godot-prototype --quit-after 300 -- --demo
```

## هيكلة المشروع

```
scenes/main.tscn          مشهد فارغ تقريباً — كلشي كيتبنى بالكود
scripts/main.gd           البيئة/الشمس/الكاميرا/HUD/الجودة/التحكم
scripts/road_data.gd      بيانات المقطع: samples، الارتفاع، terrain_height
scripts/world_builder.gd  التضاريس، الطريق، الأشجار/الصخور MultiMesh، القرية، الجبال
scripts/car.gd            سيارة arcade بالباراميتر + demo driver
export_presets.cfg        Android preset (arm64, debug printable)
```

## إلا كانت خفيفة فعلاً — الخطوة الجاية

نفس خوارزمية الطريق ديال نسخة الويب (`src/route.js`: جداول الارتفاع/الاتجاه لكل route) تقدر تتنقل لـ`road_data.gd`، ومن بعد chunk streaming حول السيارة. عندها كنقررو واش نكملو النقل الكامل ولا نبقاو في الويب المحسّن.
