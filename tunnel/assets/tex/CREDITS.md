# assets/tex credits

Everything here is produced by `tools/gen_tex.py` (helpers in `tools/tex/`, numpy + Pillow).
Regenerate with: `python3 -I tools/gen_tex.py fetch && python3 -I tools/gen_tex.py all`

## Procedural
All sets, decals and sprites are generated procedurally unless listed below
(metal_paint, metal_dark, car_floor, fabric, panel, water_n, decals.webp and all sprites are 100% procedural).

## Poly Haven scans (CC0 1.0, https://polyhaven.com - no attribution required, credited anyway)
1k JPG maps (diff / nor_gl / arm) downloaded from dl.polyhaven.org into `tools/tex/scans/`.

| set | Poly Haven asset id | how it is used |
|---|---|---|
| `ballast` | [rock_ground](https://polyhaven.com/a/rock_ground) | micro-detail (colour variation / normal / roughness / AO) blended into the procedural set |
| `block` | [concrete_block_wall](https://polyhaven.com/a/concrete_block_wall) | used as the base, repainted procedurally (off-white + green band, grime) |
| `concrete` | [concrete_floor](https://polyhaven.com/a/concrete_floor) | micro-detail (colour variation / normal / roughness / AO) blended into the procedural set |
| `floor` | [concrete_floor_worn_001](https://polyhaven.com/a/concrete_floor_worn_001) | micro-detail (colour variation / normal / roughness / AO) blended into the procedural set |
| `lining` | [concrete_floor](https://polyhaven.com/a/concrete_floor) | micro-detail (colour variation / normal / roughness / AO) blended into the procedural set |
| `rock` | [rock_face_03](https://polyhaven.com/a/rock_face_03) | used directly, colour-graded |
| `rust` | [rust_coarse_01](https://polyhaven.com/a/rust_coarse_01) | used directly, colour-graded |
| `wood` | [wood_planks](https://polyhaven.com/a/wood_planks) | used directly, colour-graded |

Without the scan files the generator falls back to the purely procedural version of each set.

## Fonts
Korean sign text in `decals.webp` is rendered with (SIL Open Font License 1.1, copies and
licence texts in `tools/tex/fonts/`):

- Gothic A1 (Black, Bold)
- Black Han Sans

The signs are generic designs; no real railway operator names or logos appear.
