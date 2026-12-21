# Demo Product Photos — attribution and licences

All photographs: **Mauro Cateb**, via Wikimedia Commons. These are local DEMO illustrations, not approved MES technical/product photographs. No generative AI images.

Derived files retain the licence of their source photograph (CC BY-SA 3.0 or 4.0). Attribution and licence apply to the listed image files, not to the application source code. Resizing/transcoding and white padding preserve the entire photographed content; no product detail was cropped.

The synthetic 18K demo product label is not an assay/certification of every pictured object. The white-gold ring and cast bracelet source descriptions identify 750 gold; the pendant source identifies gold without an assay. Wax photos show physical wax models, not finished metal jewellery.

| Local file | Source photo | Licence | Changes |
| --- | --- | --- | --- |
| ring-18k-landscape.webp | [750-white gold ring.jpg](https://commons.wikimedia.org/wiki/File:750-white_gold_ring.jpg) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | EXIF orientation applied; resized without cropping; WebP quality 82 |
| ring-18k-square.webp | [750-white gold ring.jpg](https://commons.wikimedia.org/wiki/File:750-white_gold_ring.jpg) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) | EXIF orientation applied; resized without cropping; WebP quality 82; centered on white canvas (1200, 1200) |
| pendant-gold.webp | [Gold pendant.jpg](https://commons.wikimedia.org/wiki/File:Gold_pendant.jpg) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | EXIF orientation applied; resized without cropping; WebP quality 82 |
| earrings-portrait.webp | [Pearl and gold earrings-1.jpg](https://commons.wikimedia.org/wiki/File:Pearl_and_gold_earrings-1.jpg) — Mauro Cateb | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | EXIF orientation applied; resized without cropping; WebP quality 82 |
| bracelet-landscape.webp | [Cast-gold bracelet.jpg](https://commons.wikimedia.org/wiki/File:Cast-gold_bracelet.jpg) — Mauro Cateb | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | EXIF orientation applied; resized without cropping; WebP quality 82 |
| wax-rings-landscape.webp | [3 wax rings (1).jpg](https://commons.wikimedia.org/wiki/File:3_wax_rings_%281%29.jpg) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | EXIF orientation applied; resized without cropping; WebP quality 82 |
| wax-master-square.webp | [Ring master model.JPG](https://commons.wikimedia.org/wiki/File:Ring_master_model.JPG) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | EXIF orientation applied; resized without cropping; WebP quality 82; centered on white canvas (1200, 1200) |
| wax-master-portrait.webp | [Ring master model.JPG](https://commons.wikimedia.org/wiki/File:Ring_master_model.JPG) — Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | EXIF orientation applied; resized without cropping; WebP quality 82; centered on white canvas (900, 1200) |

`broken-demo.webp` is intentionally undecodable data for the error scenario, not an actual photo. It is a local 200-response/decoding-error fixture so offline tests exercise fallback without an external 404 request.

Original source metadata and hashes of the bundled derivatives are recorded in manifest.json.

## Full layout ring · original procedural demo assets

`layout-ring/3d-front.webp`, `3d-side.webp`, `3d-back.webp`, `4d-01.webp`, `4d-02.webp`, `4d-03.webp` are six original raster renders of the same procedural jewellery mesh. Created by `scripts/render_demo_ring.mjs` (torus shank, faceted centre stone, shoulder stones, camera angles and lighting), with no external photograph or CDN. Both sets are explicitly mock media; the 4D set represents sample turntable frames, not a certified MES technical asset or actual 4D scanner capture. Not a placeholder image. Copy with the demo source; never replace official product documentation.
