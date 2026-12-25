# City asset optimisation

## Files

Rooms are meshopt-compressed with 16-bit positions (`--position-bits=16`); facades with the default 14 bits. About 30 bytes per
triangle in the rooms: occlusion as vertex colour, a second UV set for the light map, 16-bit positions.

| Rooms of | Bytes | Triangles | Budget (bytes / triangles) |
|---|---:|---:|---|
| Open Source Lab | 617,192 | 19,668 | 650,000 / 22,000 (raised: three storeys of trim around the winter garden) |
| Coding Arena | 545,480 | 16,578 | 600,000 / 22,000 (raised: round hall, stands and gallery ring) |
| Learning Academy | 542,216 | 16,954 | 600,000 / 22,000 (raised: shelves and lecture rows) |
| Innovation Hub | 414,392 | 12,610 | 500,000 / 22,000 |
| Developer Tower | 389,200 | 11,506 | 500,000 / 22,000 |
| Company Headquarters | 379,264 | 10,986 | 400,000 / 16,000 |
| Cloud Data Center | 362,652 | 11,736 | 500,000 / 22,000 |
| Node.js Building | 336,544 | 9,758 | 500,000 / 22,000 |
| Developer Marketplace | 83,408 | 2,414 | 500,000 / 22,000 |

Light maps: 87,926 to 316,176 bytes at 2048², 26,444 to 92,886 at 1024² (Low). Only the building being approached is downloaded.

## Cost in the browser

1280×800, development computer (AMD Radeon, display near 144 Hz), dev server. Draw calls / triangles per frame as the app counts them,
shadow pass included; the most of four directions in each room.

| Place | Low | Medium | High |
|---|---|---|---|
| Coding Arena, three rooms | 63 / 186,248 | 102 / 345,649 | 151 / 638,324 |
| All 92 rooms of the nine buildings | | | 64–158 / 225,570–650,730 |
| Developer Marketplace at 375 px (Auto chose Low) | 55 / 87,528 | | |

Frame time with the GPU waited for, Coding Arena stands: High median 10.9 ms (p95 11.8), Low 9.7 ms (p95 13.1).

The first measurement above, before the reduction below. Budgets in `PERFORMANCE_GUIDELINES.md`: 60 / 120,000 on Low,
100 / 300,000 on Medium, 150 / 500,000 on High. At the Coding Arena on Low, 95,474 of 186,248 triangles were the interior (rooms 16,578,
the rest furniture and staff) and the rest was city seen through the windows. The street is over budget by itself: the headquarters
report measured 150 / 779,165 there on High, after birds, pedestrians, vehicles and the Backend District were added.

## Reduced on Low and Medium (2026-12-23)

Two changes, both in [implementation](CITY_INTERIOR_IMPLEMENTATION.md): furniture beyond 4 m (Low) or 12 m (Medium) is drawn in a far
version made in the browser, and the sun's shadow map is held while the player is inside. High is unchanged.

Furniture of a whole building, every storey shown, seen from the entrance (asset test, triangles):

| Building | High (all detailed) | Medium | Low | All far |
|---|---:|---:|---:|---:|
| Cloud Data Center | 215,812 | 112,078 | 83,703 | 65,522 |
| Open Source Lab | 172,238 | 122,715 | 54,468 | 49,368 |
| Learning Academy | 154,172 | 132,637 | 74,612 | 62,703 |
| Company Headquarters | 148,016 | 121,180 | 67,936 | 41,993 |
| Developer Tower | 129,338 | 87,073 | 35,551 | 34,504 |
| Coding Arena | 120,576 | 61,474 | 34,772 | 31,304 |
| Innovation Hub | 112,860 | 83,111 | 33,483 | 29,382 |
| Node.js Building | 97,162 | 93,510 | 41,586 | 26,639 |
| Developer Marketplace | 37,912 | 37,912 | 19,106 | 10,635 |

(The Low column was taken at a 6 m reach; Low now uses 4 m, so it is lower still.)

Every room of every building, four directions, in the browser after the camera settled. Draw calls / triangles, most and mean:

| Building | Low most | Low mean | Medium most | Medium mean |
|---|---|---:|---|---:|
| Company Headquarters | 79 / 167,701 | 101,234 | 87 / 231,249 | 169,570 |
| Learning Academy | 65 / 160,002 | 109,904 | 80 / 233,605 | 163,460 |
| Innovation Hub | 66 / 136,867 | 103,920 | 82 / 209,936 | 152,038 |
| Cloud Data Center | 77 / 164,240 | 104,342 | 85 / 253,100 | 163,594 |
| Open Source Lab | 79 / 161,091 | 114,312 | 84 / 224,340 | 151,410 |
| Coding Arena | 62 / 115,749 | 91,791 | 79 / 219,723 | 163,398 |
| Developer Marketplace | 82 / 160,427 | 99,875 | 93 / 226,347 | 151,556 |
| Developer Tower | 64 / 129,946 | 96,889 | 74 / 201,174 | 143,615 |
| Node.js Building | 75 / 138,604 | 105,075 | 80 / 214,659 | 144,570 |

Coding Arena before → after: Low 63 / 186,248 → 62 / 115,749; Medium 102 / 345,649 → 79 / 219,723.

- **Medium is within its budget in every room** (at most 93 calls, 253,100 triangles).
- **Low is within its triangle budget on average** (92,000–114,000) but not in every direction: at most 115,749 to 167,701, and up to 82
  calls. What remains is the city outside the windows, not the rooms. In the Headquarters library, facing the street: 78 / 168,930, of
  which the interior is 16 / 36,670 and the two drivable cars alone 29 / 79,298. In the Data Center server hall: interior 14 / 74,242,
  the rest 39 / 59,804.
- Not re-measured: frame time (the Browser pane was hidden, which slows the page) and a phone.
- **Cars on Low (later the same day).** A parked car beyond 12 m is now drawn as one simplified mesh per material
  ([vehicles](VEHICLES.md)). Company Headquarters on Low: most 79 / 167,701 → 61 / 104,058, mean 101,234 → 85,020; the library
  view above 78 / 168,930 → 58 / 105,839. The other buildings do not look onto the cars, so their Low figures above stand.
- Next, if wanted: the Backend District and the neighbouring facades seen from the Tech buildings, then birds and pedestrians.
