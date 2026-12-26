# Memory

After every round the script asks for a garbage collection and then reads the heap, all memory including array buffers
(`allMB`), DOM listeners, and the live WebGL buffers, textures and programs. High profile.

## Repeating the same thing

| Round | What | Heap, MB | All, MB | Listeners | Buffers | Textures | Programs |
|---|---|---|---|---|---|---|---|
| 1 | All districts and the open world | 51.7 | 258 | 209 | 1,894 | 178 | 109 |
| 4 | | 52.9 | 249 | 209 | 1,789 | 174 | 109 |
| 1 | In and out of two buildings | 50.9 | 260 | 209 | 2,920 | 264 | 103 |
| 3 | | 51.5 | 260 | 209 | 2,920 | 264 | 103 |
| 1 | In and out of a car | 49.4 | 253 | 207 | 1,923 | 184 | 102 |
| 4 | | 50.3 | 254 | 207 | 1,945 | 184 | 102 |

The old build behaved the same (four rounds of districts: 50.4 to 52.3 MB heap, 246 MB in all). There was no leak to fix;
the new build keeps about 3 MB more, among other things the programs that are no longer thrown away.

## Fifteen minutes

One visit, travelling and running without a break: heap 51.8 MB after the first minute, 52.0 after the twelfth, 57.6 after
the fifteenth. Listeners 209 to 207, buffers 3,092 to 3,168, textures 264 to 266, programs 106 to 122.

In the minutes 13 and 15 frames of up to 1.5 s appeared, and the heap and the programs rose. In these minutes another
program on the same computer had started several browsers with 3D scenes. Auto quality most likely answered the lack of
speed by changing the profile, which adds materials; this was concluded from the uploads, not observed directly. The first
twelve minutes, without that disturbance, had two frames over 100 ms, both in the first minute.

## Who releases what

- Models: counted uses, released 1.5 s after the last one (`useManagedGLTF`).
- Rooms and furniture: `InteriorView.dispose` and `disposeFurniture`, also when the player leaves during preparation.
- Workers: stopped after ten idle seconds. AudioContext: one, asleep while silent.
- Shader programs: kept on purpose until the renderer goes. Their number is limited by the kinds of material.

The performance panel (F9) shows the heap before garbage collection, so several hundred megabytes there are normal.
