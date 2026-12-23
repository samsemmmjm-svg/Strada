<div align="center">

<img src="download/cover.jpg" alt="STRADA — Free Driving Game for Android" width="100%">

# STRADA — Passo Sera

**Drive the coastal roads of Lago di Sera. Race six rivals to Punta Stella, build your garage, chase the sunset — then the rain.**

### ⬇ [DOWNLOAD APK — FREE](https://github.com/samsemmmjm-svg/Strada/releases/download/apk-v1/Strada.apk) &nbsp;·&nbsp; [▶ WATCH THE TRAILER](https://github.com/samsemmmjm-svg/Strada/blob/main/media/Strada-Trailer-v2.mp4)

`FREE` · `ANDROID 7.0+` · `OFFLINE` · `NO ACCOUNT` · `NO ADS`

</div>

---

## Install in 30 seconds

1. **Download** `Strada.apk` with the link above.
2. **Open the file** on your Android phone. If asked, allow installs from your browser.
3. **Play.** STRADA installs like any app and works offline forever.

## Everything inside

| | |
|---|---|
| 🚗 **Three cars** | Corsa 6S, Falco R and Strale 82 — real specs, eight paint finishes each, live 3D garage. |
| 🏁 **Road races** | Six drivers on the grid, live position, split times, wet braking zones to Punta Stella. |
| ⏱️ **Time trial** | One road, six sectors. Beat the clock and your own personal best. |
| 🗺️ **Six regions** | Lago di Sera, Bosco Verde, San Luca, Val di Rocca, Passo delle Aquile, Costa d'Oro. |
| 🌧️ **Rain & sunset** | Dynamic weather — golden coastal light or a storm with working wipers. |
| 📸 **Photo mode** | Orbit the car, set light and depth, save pictures straight to your phone. |
| 🎥 **Five cameras** | Chase, wide, hood, bumper and a full cockpit with working dials and GPS. |
| 🤝 **Private drive** | Invite a friend and share the same road — two drivers, one coast. |
| 📱 **Made for phones** | Touch controls, adjustable graphics, fully offline once installed. |
| 🔧 **Honest damage model** | A brush on the guardrail is cosmetic and light damage heals as you drive. A real crash still costs: in a race or time trial the dents stay on the car and a repair adds 5 s to the clock. |

## Real game material

Screenshots taken inside the game's Photo mode:

<table>
<tr>
<td><img src="public/plates/2.webp" width="260" alt="Lago di Sera"></td>
<td><img src="public/plates/5.webp" width="260" alt="Verona Corsa 6S"></td>
<td><img src="public/plates/8.webp" width="260" alt="Verona Falco R"></td>
</tr>
<tr>
<td><img src="public/plates/6.webp" width="260" alt="Verona Strale 82"></td>
<td><img src="public/plates/1.webp" width="260" alt="Sunset coast"></td>
<td><img src="public/plates/3.webp" width="260" alt="Coastal road"></td>
</tr>
</table>

**Trailer (46 s, real gameplay and real interface):**
[Watch Strada-Trailer-v2.mp4](https://github.com/samsemmmjm-svg/Strada/blob/main/media/Strada-Trailer-v2.mp4) ·
[Vertical cut for TikTok / Reels](https://github.com/samsemmmjm-svg/Strada/blob/main/media/Strada-Trailer-vertical.mp4)

## Controls

| Key | Action | Key | Action |
|---|---|---|---|
| W / S | Accelerate / brake | Esc | Pause / back |
| A / D | Steer | C | Change camera |
| Space | Handbrake | R | Repair car |
| P | Photo mode | M / N | Sound / music change |

On a phone, use the on-screen touch controls. Press **W** to set off. Press **Esc** for **Change car**, **Route**, **Photo mode**, **Controls**, **Settings**, **Road race** and **Time trial**.

---

<div align="center">

### DEVELOPED BY KATSURAGI

Free driving game for Android · v1.2 · No ads · No account · Works offline
Game code and original assets released under the MIT license.

</div>

---

## Development

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm run build` to create the static website in `dist/`. Run `npm run portable` to build the standalone HTML file in `play/`. That file embeds all geometry, surfaces, music, gallery images and executable code. It can be copied to another computer as a single file.

```sh
npm test
npm run verify:route
npm run verify:portable
node tools/check-canopy.mjs
node tools/check-signs.mjs long
node tools/check-audio.mjs --quick
```

`npm run verify:shaders` requires the Khronos `glslangValidator` executable on PATH or in `GLSLANG_VALIDATOR`. The optional browser checks use the installed Google Chrome and Playwright. `node tools/drive-check.mjs` tests the offline version silently. Set `WEBSITE` to a game URL to check a hosted build instead.

### Running a private server

The portable file and a plain static host support solo play. To exercise multiplayer on one development machine, run the following after `npm ci`.

```sh
npm run build
node tools/drive-preview.mjs
```

Open the temporary host URL printed in your terminal, then use a second browser profile for the invitation. The preview listens on the loopback interface and uses an in-memory SQLite database. Closing it clears test credentials. The checks below each start an isolated preview with disposable credentials. Run them one at a time after the build with Chrome installed. The interface and two-driver checks use hardware-accelerated WebGL.

```sh
# Seat admission, third-player rejection, network interruption and recovery
node tools/check-link.mjs
# Phone and desktop menus, audio sliders, touch layout and QR code size
node tools/check-interface.mjs
# Manual invitation entry, same-model cars, high-DPI phone, collision and repair
node tools/check-duo.mjs --same --code --retina --reload-host --impact
# Server relay without WebRTC, reload during play, impact and tyre damage
node tools/check-duo.mjs --relay --reload --impact
```

For a separate deployment, serve `dist/` and the Worker in `server/index.js` from the same HTTPS origin. Bind the asset service as `ASSETS` and a D1 database as `DB`. Apply `server/drizzle/0000_private_drive.sql` once. Generate your own private launcher with `node tools/host-access.mjs https://your-site.example`. The command creates `STRADA-Privat.html` in your home directory and prints the digest for the server secret `STRADA_HOST_SHA256`. Keep the launcher outside the repository and deployment. Changing that secret invalidates the old host pass. Existing sessions keep their own seat credentials until closed or expired.

### Editing the world

- `art/Verona.blend` contains the three player cars. `art/Lampglass.blend` holds the lamp optics. `art/Cockpits.blend` contains the three interiors. The corresponding Python scripts construct meshes in metres. Blender 5.2 was used to generate them.
- `src/route.js` defines the road and terrain. A landscape worker streams 80 m packets. `src/renderer.js` coordinates light, road reflections, cabin mirrors and camera views. `src/fidelity.js` defines the six presets.
- `src/drive.js` advances the simulation. `src/damage-core.js` computes panel deformation. `src/contact-trails.js` follows tyre contact positions. `src/engine.js` connects the real-time synthesizers to the AudioWorklet.
- `src/instrument-type.js` holds the original vector legends. `src/cockpit-dials.js` draws the working instruments. `public/plates/` contains the owner's nine Photo mode pictures.
- Regenerate affected terrain tables with `node tools/crinale.mjs`, `node tools/riva.mjs` and `node tools/relief.mjs` after changing the route. Recheck pre-positioned props and bridges.

## Films

The 40-second trailer uses all three cars, race cameras, a staged guardrail impact driven by the collision solver, the mountain pass and the final coastal road. The revised 30-second Falco cut has its own soundtrack. See [Film workflow](FILMS.md) for reproduction and credits. Include the relevant music credit and links when posting either film.

## License

The game code, original assets, procedural generators and Blender scenes are released under the [MIT license](LICENSE). The two separately licensed film tracks are not bundled. See [FILMS.md](FILMS.md) for the corresponding credits and links. The game's own soundtrack (`public/sound/`) is original and generated in-house by `art/score.py`.

Three.js and other libraries retain their own licences. The source kit includes [Three.js](THREE-LICENSE.txt) and [QR Code Generator](QR-LICENSE.txt) licence notices. The offline HTML and hosted edition include both notices.
