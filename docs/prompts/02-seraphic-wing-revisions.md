# Prompt สร้างและแก้ปีก Seraphic

เอกสารนี้เก็บ prompt สร้างปีกจากสไปรต์และข้อความแก้ปีกที่ส่งจริงตามลำดับ รวมถึงการปรับท่าบินที่ใช้ตรวจปีกและสัดส่วนของมังกร

## คำขอสร้างปีกและนำไปใช้แทนของเดิม

> อยากได้ปีกเหมือน sprite design นี้
> และทำเสร็จก็นำไปใช้แทนอันเดิมเลย

![สไปรต์ปีก Seraphic สี่ชิ้นและคีย์เฟรมการกระพือ](../references/02-seraphic-wing-spritesheet.png)

## Prompt ต้นฉบับของโมดูลปีก


```text
Build a standalone interactive 3D procedural module of the "Divine Flame Dragon — 4-Wing Seraphic System" strictly matching the attached Modular Asset Sheet & Spritesheet, using Three.js.

### 1. Strict Geometry & Style Rules
- **Style**: Stud Low-Poly, Flat-Shaded (`flatShading: true`), strictly ONE solid color per mesh (zero image textures).
- **Beveled Low-Poly Shapes (NO Raw Boxes or Thin Needles)**:
  - Build every wing frame, socket bracket, and diamond joint using a `createBeveledExtrude()` helper (`THREE.ExtrudeGeometry` with `bevelEnabled: true`, 45-degree chamfered edges).
  - Build every flame feather blade using a custom sculpted low-poly faceted sword/diamond prism geometry (wide mid-section tapering cleanly to a sharp angled tip, hexagonal/diamond cross-section with crisp central ridge) — NEVER thin needle cones or flat 2D planes.
- **Crisp Facet Definition & Controlled Glow**:
  - Add subtle dark maroon edge lines (`THREE.EdgesGeometry`, threshold `28°`, color `#3A0A0E`, opacity `0.35`) so every faceted ridge reads cleanly.
  - Keep post-processing bloom OFF or ultra-subtle. Cap `emissiveIntensity` at `0.25–0.50` (increasing to `0.75` ONLY during the `Inferno Flare` state) so gold/amber feathers never blow out to solid white.
- **Polygon Budget**: Keep the complete 4-wing assembly optimized around **800–1,400 triangles total** so it easily fits inside a 2,000–4,000 triangle mini-boss budget.

### 2. Exact Color Palette (Solid Flat-Shaded Hex)
- Dark Maroon (inner joint recesses & dark base trim): `#5C1116`
- Crimson (inner wing bone core): `#9E1B1E`
- Ruby (outermost feather blade tier / deep edge): `#C9302C`
- Vermilion (outer flame feather blades): `#D94E1F`
- Solar Amber (mid-layer flame feather blades): `#FF9F1C`
- Divine Gold (studded wing frames, socket brackets, diamond joint gems, inner bright feather cores): `#FFE66D` (frame slightly deeper metallic-warm gold `#E8C44C`, glowing blade core `#FFE66D`)
- Ivory White (flare discharge inner core highlight): `#FFF8E7`

### 3. Modular Scene Hierarchy & Joint Pivots (`SeraphicWingsRoot`)
Design with exact left/right symmetry and clean rigging pivots so the exported `.GLB` can be directly parented to any dragon/boss torso:
- `SeraphicWingsRoot` (origin `[0, 0, 0]` centered between shoulder blades)
  - `Bracket_Left` & `Bracket_Right`: Vertical beveled golden socket blocks mounted symmetrically on either side of the spine, each featuring 2 neat circular studs (`CylinderGeometry`, 8-sided) and upper/lower hinged socket joints (`#5C1116` inner axle).
  - `Wing_UpperLeft` & `Wing_UpperRight` (pivoted cleanly at the upper socket):
    - `Frame_UpperArm` -> `Elbow_DiamondGem` (beveled golden diamond boss) -> `Frame_Forearm` (sweeping upward and outward at ~38–42° in Front View, slightly swept back in Side View, lined with 4–5 uniform circular studs along the top ridge).
    - `FeatherArray_Upper`: 2 overlapping fanned layers of broad faceted flame blades attached cleanly along the trailing edge:
      - Primary Outer Row (5–6 long progressively tapering blades fanning to a dramatic wingtip, alternating/layered in `#C9302C`, `#D94E1F`, `#FF9F1C`).
      - Secondary Inner Glow Row (4–5 shorter overlapping inner blades in `#FF9F1C` and `#FFE66D` nestled neatly over the base of the primaries).
  - `Wing_LowerLeft` & `Wing_LowerRight` (pivoted cleanly at the lower socket, ~68% scale of upper wings):
    - `Frame_LowerArch`: Compact arched golden studded frame angling downward and outward at ~20–25° to form a crisp **Seraphic X-Formation** in Front View.
    - `FeatherArray_Lower`: 2 compact fanned rows of 5–6 broad sculpted flame blades (`#C9302C` -> `#D94E1F` -> `#FF9F1C` -> `#FFE66D`) mirroring the upper wing style.

### 4. Interactive 6-Frame Animation States (Matching the Spritesheet)
Implement both **smooth continuous 60 FPS looping** AND **step-by-step Frame Inspection** matching the 6 keyframes on the spritesheet:
1. `01: Rest / Primed` — Neutral seraphic X-formation, slight rhythmic breathing hover.
2. `02: Upstroke / Initiation` — Upper and lower wings draw upward and inward with subtle feather-blade lag.
3. `03: Max Extension` — Full wide majestic X-spread at peak lift, feathers fanned fully open.
4. `04: Downstroke Power` — Powerful downward sweep compressing the lower angle with dynamic feather flex.
5. `05: Inferno Flare / Discharge` — Wings thrust wide open, inner feather blades scale up slightly (+10%), emissive glow pulses `#FFF8E7` / `#FFE66D`, and tiny faceted solar spark cubes burst off the wingtips.
6. `06: Recovery / Sweep` — Smooth folding recovery sweep back into `Rest`.
Plus a `Continuous Flap Loop` mode and a `Static / Export Pose` mode.

### 5. Studio UI, Inspection & Export Controls
- **Studio**: Light blueprint-grid studio backdrop, crisp 3-point + hemisphere lighting, `OrbitControls`, and camera presets (`3/4 Hero`, `Front X-View`, `Side Profile`, `Top View`).
- **HUD Controls**:
  - **View Mode**: `Full 4-Wing Assembly` | `Exploded Modular Breakdown` (smoothly separates Brackets, Upper Wings, Lower Wings, and Sample Feather Blades for inspection).
  - **Animation Mode**: `Continuous Flap Loop`, `Static / Export Pose`, or direct 6-Frame selector buttons (`F1`–`F6`).
  - **Toggles**: `Show Studs`, `Show Edge Lines`, `Show Flare Sparks`, `Wireframe`, `Auto-Rotate`.
  - **Live Stats Badge**: Exact `Mesh Count` and `Triangle Count`.
  - **Export Buttons** (`GLTFExporter` & `OBJExporter`):
    - `Export .GLB (Full 4-Wing Assembly)` — exports `SeraphicWingsRoot` in clean `Static` pose.
    - `Export .GLB (Single Upper + Lower Pair)` — exports left side modular pieces for manual mirroring in Blender/Roblox Studio.
    - `Export .OBJ` — downloads clean `.obj` mesh.
```


## ข้อความแก้ไขที่ใช้จริง

### 1. จุดยึดปีกและจังหวะกระพือ

> ทีนี้มาปรับเรื่องตำแหน่งปีก และคิดภาพนะการบินปีกจะต้องสะบัดแบบไหน แบบนี้เหมือนมันแกว่งแปลกๆอะ

### 2. องศาปีกและการเชื่อมกับลำตัว

> ปีกมันต้องไม่ตั้งขนาดนี้ป่าว เราอาจจะปรับองศามั้ยเพราะเวลามังกรบินจริงๆ องศาการใส่ปีกน่าจะต้องแบบนี้ และคุณช่วยทำให้มันดูเหมือนเป็นส่วนของร่างกายมังกรตัวนี้หน่อย อันนี้เหมือนเครื่องประดับไม่ได้เป็นหนึ่งเดียวกัน

![ภาพอ้างอิงโครงปีกและรอยต่อเข้ากับลำตัว](../references/03-organic-wing-anatomy.png)

### 3. คืนทรงปีกเดิมและเก็บแบบพังผืดเป็นอีกตัวเลือก

> ฉันหมายถึงจะใช้ปีกปแบบเดิมแต่แค่ปรับอะ แต่เอาอันนี้เก็บไว้อีกแบบก็ได้เผื่อใช้

### 4. ขยายขนาดปีกให้สัมพันธ์กับลำตัว

> ทำขนาดให้ใหญ่ๆหน่อยปีกอะ ให้เหมาะสมกับร่างกาย ตอนนี้ดูปีกเล็กไปหน่อยป่ะ ของมังกรอะลองไปหาข้อมูลก็ได้

### 5. ย้ายโคนปีกไปด้านหน้าและกดมุมปีกในท่ายืนสี่ขา

> ขยับปีกมาด้านหน้าหน่อย แล้วก็คว่ำลงหน่อย องศามันไม่น่าจะตรงขนาดนี้นะมังกร มันยืนแบบ4ขา บอกแล้ว

![ภาพมุมข้างสำหรับปรับตำแหน่งโคนปีก](../references/04-wing-mount-side-view.png)

### 6. ท่าบินและองศาขา

> ทีนี้มาปรับเรื่องการบิน ขาต้องเป็นองศาแบบใด ปรับด้วย ตอนนี้การบินไม่ควรจะเป็นแค่การยกขามันควรจะไปด้านหลัง และบินตัวจะเอนมาข้างหน้าด้วย ไปหาเรื่อง animation anatomy movement ของมังกรตอนบินเพิ่มก็ได้ ละมาปรับ

### 7. ตรวจความเป็นธรรมชาติของท่าบิน

> มาดูตอนนี้สิ ไม่เป็นธรรมชาติอะ เช็คด้วย

![ภาพมุมข้างที่ใช้ตรวจท่าบิน](../references/05-flight-pose-review.png)

### 8. ปรับระดับขาเพื่อเปรียบเทียบ

> เอาขาลงมาหน่อยนึงหน่อย

> รู้สึกว่าขายกสูงไปนิดอะ ปรับองศาขาลงมาทีละนิดหน่อย ลองทำมาหลายๆระดับให้ฉันลอง
