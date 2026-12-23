# Pan-cancer 3D UMAP

| Item | Value |
|---|---|
| Version date | 2026-12-22 |
| Annotation | L4 v1.4 |
| Annotated cells | 2,375,295 (immune and stromal cells) |
| Cancer types | 26 (assigned for 2,188,044 cells; the rest are shown as "Not matched") |
| Major types / subtypes | 10 / 159 |
| Points shown in the figure | 73,899 |
| Points in `atlas_points.csv` | 32,000 |
| Sampling seed | 20261222 |

## Sampling

1. 70,000 cells were drawn by simple random sampling from all 2,375,295 annotated cells.
2. Each subtype with fewer than 150 sampled cells was topped up at random to 150 cells. This added 3,899 cells across 44 subtypes, so rare subtypes are over-represented in the figure.
3. `atlas_points.csv` is a random subset of the 70,000 cells in step 1 and contains no topped-up cells.

## Coordinates

The 3D UMAP was fitted on 500,000 cells, including every cell shown, from a 35-dimensional Harmony embedding (umap-learn; 30 neighbours, minimum distance 0.3, seed 20261220). Coordinates are rounded to three decimals. The layout is for display; distances between groups are not quantitative.

## Labels

Subtype names are the released annotation names, unchanged. Names containing `Unresolved` or `Mixed` mark clusters whose identity is not settled.

## Files

- `umap3d_final_annotation_interactive.html`: the interactive figure, with its local Plotly library in `umap3d_final_annotation_interactive_files/`.
- `umap-interactive.html`, `umap-interactive.js`: the wrapper used by the website.
- `atlas_points.csv`: columns `umap_1`, `umap_2`, `umap_3`, `major_type`, `subtype`.
- `atlas_points.bin`, `atlas_points.json`: the same 32,000 points packed for the homepage preview, with the figure colours and the major type of each subtype. The homepage colours points by four groups (T/NK, myeloid, B lineage, stroma) instead of the figure colours.

No cell, sample or patient identifiers are included.
