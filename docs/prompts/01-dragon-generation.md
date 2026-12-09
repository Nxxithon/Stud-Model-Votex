# Prompt สร้างมังกรครั้งแรก

ข้อความด้านล่างคือ prompt ต้นฉบับที่ใช้สร้าง Divine Flame Dragon ใน Three.js

![แบบมังกรและรายละเอียดโมเดล](../references/01-dragon-design-sheet.png)

## Prompt ต้นฉบับ


```text
Build an interactive 3D procedural model of the "Divine Flame Dragon Mini-Boss (4-Wing Divine Form)" based on the attached design sheet, using Three.js.

### 1. Visual Style & Sculpted Low-Poly Rules (Strict)
- **Theme**: Regal, chunky mini-boss fire dragon with **natural bare scaly dragon skin** (ZERO armor plates, ZERO metal shoulder guards, ZERO mechanical straps).
- **Beveled & Tapered Geometry (NO Raw Sharp Boxes)**: Do NOT build the dragon out of plain 90-degree `THREE.BoxGeometry` blocks. Create a reusable `createBeveledBlock(w, h, d, bevel)` helper using `THREE.ExtrudeGeometry` (`bevelEnabled: true, bevelThickness, bevelSize, bevelSegments: 1`) along with tapered prisms/cylinders so every body part has crisp 45-degree chamfered edges and organic sculpted curves.
- **One Solid Color Per Mesh**: Use `flatShading: true` and `MeshStandardMaterial` (roughness `0.65`, metalness `0.05`, zero image textures).
- **Crisp Facet Definition & Controlled Glow**:
  - Add subtle dark maroon edge lines (`THREE.EdgesGeometry`, threshold angle `28°`, color `#3A0A0E`, opacity `0.35`) on body and scale meshes so every faceted angle reads clearly.
  - Keep lighting clean with NO heavy blinding post-processing bloom. Limit `emissiveIntensity` to `0.25–0.55` on glowing eyes, halo, flame breath, and energy wings so gold/amber colors stay sharp and never blow out to solid white.
- **Geometry Budget**: Keep total scene complexity optimized around **2,000–4,000 triangles** for the dragon mesh.

### 2. Exact Color Palette (Solid Flat-Shaded Hex)
- Dark Maroon (dorsal spine spikes, heavy brow ridges, nostril indents): `#5C1116`
- Deep Crimson (main natural dragon skin, muscular legs, tail): `#9E1B1E`
- Bright Ruby (upper scale accents, outer flame accents): `#C9302C`
- Warm Tan (segmented overlapping throat, chest, belly, and under-tail scales): `#E8C07D`
- Blazing Vermilion (outer edge of divine wing blades & fire breath): `#D94E1F`
- Solar Amber (mid-layer divine energy wing feathers, fire mid-core, sparks): `#FF9F1C`
- Divine Gold (crown horns, claws, eyes, head halo ring, studded wing frames): `#FFE66D`
- Ivory White (sharp teeth, white-hot flame core, floating smoke blocks): `#FFF8E7`

### 3. Compact Mini-Boss Proportions & Modular Hierarchy (`BossRoot`)
Build a clean, named scene graph with proper joint pivots and organic dragon curves matching the Side View and Front View silhouette:
- `BossRoot`
  - `Torso_Main`: Short, stout, barrel-chested dragon torso (NOT a long flat rectangle). Swells proudly at the chest and curves upward into the neck, tapering toward the hips.
    - Wrapped underneath with overlapping curved trapezoidal tan belly plates (`#E8C07D`).
    - Dorsal back lined with a central row of dark maroon triangular ridge spikes (`#5C1116`) flanked by 2 neat parallel rows of low-profile circular studs (`CylinderGeometry`, 8-sided).
  - `Neck_Group`: 3 stacked, tilted beveled segments rising UPWARD in a proud dragon S-curve from the chest (NOT sticking straight out horizontally), with continuous tan throat plates along the front.
    - `Head_Main` (chunky oversized mini-boss scale, ~40% of torso length):
      - Tapered beveled crimson snout with nostril indents, angry dark maroon brow ridges, and swept-back cheek spikes.
      - 4 curved, multi-segment tapered golden crown horns (`#FFE66D` — 2 large upper horns curving up and back, 2 smaller lower cheek horns).
      - Recessed angled glowing amber-gold eyes (`#FFE66D`).
      - **`Divine_HaloRing` (CRITICAL: Parented directly inside `Head_Main`, NOT `Torso_Main`)**: Solid chunky 8-sided beveled octagonal golden ring (`#FFE66D`) with 8 neat circular studs evenly spaced on its top face, hovering cleanly ~0.45 units directly above the skull and crown horns (tilted slightly back ~10°), moving naturally with the head.
      - `Jaw_Lower` (pivoted at back of mouth): Chunky crimson lower jaw lined with sharp 4-sided conical ivory teeth (`#FFF8E7`, NOT square blocks) and a warm glowing inner mouth.
  - `Leg_FrontLeft` & `Leg_FrontRight` (pivoted at shoulders, bent muscular stance — NOT straight vertical poles):
    - Thick beveled shoulder muscle (with a neat 2x2 circular stud patch on the outer side) angled slightly back -> sturdy forearm angled forward -> broad planted paw with 3 curved tapered golden claws (`#FFE66D`).
  - `Leg_BackLeft` & `Leg_BackRight` (pivoted at hips):
    - Thick powerful angled haunch/thigh (with a neat 2x3 circular stud patch on the outer side) sloping forward-down -> backward-bent knee/hock joint -> sturdy ankle -> broad hind paw with 3 golden claws.
  - `Tail_Segment1` -> `Tail_Segment2` -> `Tail_Segment3` -> `Tail_Segment4` -> `Tail_FlameTip` (chained pivots):
    - Progressively tapering beveled segments sweeping downward from the hips and curling gracefully **UPWARD** into a J-curve at the tip.
    - Dark maroon triangular ridge spikes along the top, tan belly plates underneath, capped cleanly with a sculpted multi-layered faceted flame tuft (overlapping beveled diamond/teardrop cones in `#D94E1F`, `#FF9F1C`, `#FFE66D`). Keep smoke cubes strictly away from the tail tip.
  - `Wings_Divine4_Group` (Parented to upper `Torso_Main`):
    - `DivineWing_UpperLeft`, `DivineWing_UpperRight`, `DivineWing_LowerLeft`, `DivineWing_LowerRight`: Arranged in a majestic seraphic **X-silhouette** in Front View (2 larger upper wings sweeping up-and-out at ~40°, 2 slightly smaller lower wings sweeping down-and-out at ~20°), swept gracefully backward in Side View.
    - Each wing features an articulated beveled **golden structural frame** (`#FFE66D` / `#E5B94C` with a diamond shoulder joint gem and 4–5 neat circular studs along the top edge).
    - Attached cleanly along the trailing edge of each frame are **5 broad, sculpted, beveled low-poly feather blades** (wide faceted diamond/sword-like solar feathers fanned cleanly — NOT thin spikes), layered in `#D94E1F` outer edges, `#FF9F1C` mid-blades, and `#FFE66D` inner cores.

### 4. Separated VFX (`VFX_Group`)
Keep all VFX cleanly outside `BossRoot` for effortless game-asset exporting:
- `Faceted_FireBreath`: Multi-layered sculpted low-poly jagged cone of fire (`#FFF8E7` core, `#FFE66D` inner, `#FF9F1C` mid, `#D94E1F` outer facets) projecting dynamically from the open mouth.
- `Solar_StudSparks`: 5–6 small floating glowing studded cubes orbiting softly around the dragon.
- `Ember_SmokeBlocks`: 2–3 small clusters of stacked low-poly `#FFF8E7` / light-grey smoke cubes floating well away from the body and tail.

### 5. Animations (Loopable & Switchable, 60 FPS)
1. `Idle (Divine Stance)`: Commanding chest breathing, rhythmic slow seraphic hover-flap of all 4 divine wings, smooth slow rotation and gentle float of `Divine_HaloRing` above the head, orbiting `Solar_StudSparks`.
2. `Fly / Patrol`: Dynamic mid-air flight cycle with synchronized 4-wing beats, sinusoidal chained J-tail wave (`Tail_Segment1` -> `Tail_Segment4`), legs tucked slightly back, forward body pitch.
3. `Boss Skill (Inferno Breath)`: Dragon rears its S-curved neck back briefly then roars forward with `Jaw_Lower` wide open, `Faceted_FireBreath` surges and flickers dynamically, all 4 divine wings flare wide, and `Divine_HaloRing` spins faster with a bright golden pulse.
4. `Static / T-Pose`: Completely neutral symmetrical rest pose with mouth closed (for clean rigging and export).

### 6. Interactive Studio UI & Export Controls
- **Studio Setup**: Clean light blueprint-grid studio backdrop with crisp 3-point directional + hemisphere lighting, smooth `OrbitControls`, and camera preset buttons (`3/4 Hero`, `Front`, `Side`, `Top`).
- **Floating HUD Panel**:
  - Animation selector (`Idle`, `Fly / Patrol`, `Inferno Breath`, `Static`).
  - Toggle switches: `Show VFX (Fire & Smoke)`, `Show Studs`, `Show Edge Lines`, `Wireframe`, `Auto-Rotate`.
  - Live Stats Badge showing exact `Mesh Count` and `Triangle Count`.
  - **Export Buttons** (`GLTFExporter` & `OBJExporter`):
    - `Export .GLB (Dragon Only)` — exports `BossRoot` in `Static` pose without `VFX_Group`.
    - `Export .GLB (Full + VFX)` — exports `BossRoot` + `VFX_Group`.
    - `Export .OBJ` — downloads clean `.obj` mesh of the dragon.
```
