# Vehicle specification profiles

One profile per car in `src/features/vehicles/config/profiles.ts`, SI units, frozen data. Physics, sound, gearbox, dashboard and
AI traffic read the same profile. These tables are a copy of 2026-12-26; the code is what runs.

**How sure is this?** The sources were read as search-result extracts, not opened page by page. `estimated` in each profile names
what nobody published. An estimate follows from the size and kind of the car, or was fitted so that the model comes near a
published test. A fitted value makes that one test agree by design; it is no independent proof.

## Published or derived from published data

Mass is without the driver; the model adds 75 kg.

| Car | Version | Mass, kg | Power, PS at rpm | Torque, Nm at rpm | Gearbox | Drive |
|---|---|---|---|---|---|---|
| gentra | Chevrolet Gentra 1.5, 6-speed automatic | 1300 | 107 at 5800 | 141 at 3600–4000 | automatic, 6 | fwd |
| malibu | Chevrolet Malibu 2.0T Premier 2019, 9-speed automatic | 1462 | 253 at 5300 | 353 at 2000–5000 | automatic, 9 | fwd |
| tahoe | Chevrolet Tahoe 5.3 V8 4WD 2017, 6-speed automatic | 2609 | 360 at 5600 | 519 at 3800–4400 | automatic, 6 | awd |
| traverse | Chevrolet Traverse LT 2.5T 2025, 8-speed automatic | 2110 | 333 at 5500 | 442 at 2200–4500 | automatic, 8 | awd |
| equinox | Chevrolet Equinox RS 1.5T AWD 2025, 8-speed automatic | 1646 | 177 at 5600 | 275 at 2000–4000 | automatic, 8 | awd |
| onix | Chevrolet Onix 1.2 Turbo, 6-speed automatic | 1150 | 132 at 5500 | 190 at 2000–4500 | automatic, 6 | fwd |
| cobalt | Chevrolet Cobalt 1.5 LTZ, 6-speed automatic | 1168 | 106 at 5800 | 134 at 3800–4200 | automatic, 6 | fwd |
| damas | Chevrolet Damas 0.8, 5-speed manual | 935 | 38 at 5000 | 64 at 2800–3200 | manual, 5 | rwd |
| captiva | Chevrolet Captiva 1.5T Premier 2024, CVT | 1520 | 149 at 5200 | 250 at 2000–4000 | cvt | fwd |
| tracker | Chevrolet Tracker 335T 1.3 (China), CVT | 1295 | 164 at 5500 | 240 at 1800–4400 | cvt | fwd |
| monza | Chevrolet Monza 1.5 2023 (China), 6-speed dual clutch | 1260 | 113 at 6000 | 141 at 4000–4400 | dct, 6 | fwd |
| bmw-x5 | BMW X5 xDrive40i (G05), 8-speed automatic | 2060 | 340 at 5500 | 450 at 1750–4700 | automatic, 8 | awd |
| bmw-m2 | BMW M2 (G87) 460 hp, 8-speed automatic | 1725 | 460 at 6250 | 550 at 2650–5870 | automatic, 8 | rwd, LSD |
| bmw-m3-e36 | BMW M3 3.2 (E36), 6-speed manual | 1460 | 321 at 7400 | 350 at 3200–3800 | manual, 6 | rwd, LSD |
| amg-gt | Mercedes-AMG GT (C190) 462 hp, 7-speed dual clutch | 1615 | 462 at 6000 | 600 at 1600–5000 | dct, 7 | rwd, LSD |
| mercedes-300-sl | Mercedes-Benz 300 SL (W198) 1954, 4-speed manual | 1295 | 215 at 5800 | 274 at 4400–4800 | manual, 4 | rwd |
| g-class | Mercedes-Benz G 500 (W463, 2018), 9-speed automatic | 2429 | 422 at 5250 | 610 at 2000–4750 | automatic, 9 | awd |

Several entries of this table are estimates too, above all engine speeds; the last table names them.

## Chassis (estimated for every car)

No source gave centres of mass, weight distribution, springs, dampers, roll, steering or tyre pressure for any of them.
The tyre grip is relative to the reference tyre on dry asphalt and was fitted to braking and skidpad figures where there were any.
Every car has ABS, TCS and ESC. This is a decision for the game, not a fact about the originals: the Damas and the 300 SL were built without them and the
E36 is modelled after a car with anti-lock brakes only. With them, keys that know only full throttle do not spin a rear-driven car; the player can switch them off.

| Car | Centre of mass, m | Front, % | Drag area, m² | Limiter, km/h | Tyre grip | Pressure, psi | Brakes, m/s² | Springs, Hz / damping | Roll at 1 g | Aids |
|---|---|---|---|---|---|---|---|---|---|---|
| gentra | 0.53 | 61 | 0.76 | none | 0.94 | 32 | 11 | 1.35 / 0.32 | 5° | ABS, TCS, ESC |
| malibu | 0.54 | 60 | 0.64 | 209 | 1 | 35 | 11.5 | 1.35 / 0.34 | 4.4° | ABS, TCS, ESC |
| tahoe | 0.76 | 52 | 1.2 | 180 | 0.9 | 35 | 10 | 1.25 / 0.3 | 6.4° | ABS, TCS, ESC |
| traverse | 0.7 | 56 | 0.98 | 210 | 0.94 | 35 | 11 | 1.3 / 0.32 | 5.6° | ABS, TCS, ESC |
| equinox | 0.65 | 58 | 0.86 | 200 | 0.95 | 35 | 11 | 1.4 / 0.33 | 5.4° | ABS, TCS, ESC |
| onix | 0.53 | 62 | 0.69 | none | 0.96 | 33 | 11 | 1.4 / 0.33 | 4.8° | ABS, TCS, ESC |
| cobalt | 0.53 | 60 | 0.8 | none | 0.94 | 32 | 11 | 1.35 / 0.31 | 5.4° | ABS, TCS, ESC |
| damas | 0.66 | 53 | 1 | none | 0.84 | 32 | 9.5 | 1.5 / 0.28 | 7° | ABS, TCS, ESC (added) |
| captiva | 0.65 | 59 | 0.9 | 180 | 0.92 | 33 | 11 | 1.35 / 0.31 | 5.8° | ABS, TCS, ESC |
| tracker | 0.6 | 60 | 0.78 | 198 | 0.95 | 33 | 11 | 1.45 / 0.33 | 5° | ABS, TCS, ESC |
| monza | 0.53 | 60 | 0.72 | none | 0.96 | 33 | 11 | 1.4 / 0.33 | 4.6° | ABS, TCS, ESC |
| bmw-x5 | 0.68 | 50 | 0.93 | 243 | 1.04 | 35 | 12 | 1.4 / 0.36 | 4° | ABS, TCS, ESC |
| bmw-m2 | 0.5 | 53 | 0.77 | 250 | 1.13 | 35 | 13.5 | 1.75 / 0.4 | 2.6° | ABS, TCS, ESC |
| bmw-m3-e36 | 0.49 | 51 | 0.66 | 250 | 1.05 | 34 | 12 | 1.6 / 0.36 | 3.4° | ABS, TCS, ESC (added) |
| amg-gt | 0.46 | 47 | 0.76 | 304 | 1.16 | 33 | 14 | 1.85 / 0.42 | 2.2° | ABS, TCS, ESC |
| mercedes-300-sl | 0.5 | 48 | 0.7 | none | 0.8 | 30 | 9.5 | 1.4 / 0.28 | 5° | ABS, TCS, ESC (added) |
| g-class | 0.8 | 53 | 1.55 | 210 | 0.93 | 34 | 11 | 1.35 / 0.33 | 6° | ABS, TCS, ESC |

## Sources

"Chassis" in the last column stands for centre of mass, weight distribution, suspension, steering, brakes and tyre pressure.

| Car | Sources | Conflicts and doubts | Estimated or fitted |
|---|---|---|---|
| gentra | [auto-data](https://auto-data.net/en/ravon-gentra-1.5-107hp-automatic-34068), [cararac](https://cararac.com/spec/ravon/gentra/) | auto.mail.ru gives 11.9 s and 164 km/h instead | chassis, gearbox, dragArea, tyre, redline, aids |
| malibu | [Yahoo on the 2.0T](https://autos.yahoo.com/2017-chevrolet-malibu-233200781.html), [2016 1.5T sheet](https://autos.yahoo.com/chevrolet-malibu-1-5t-simply-170500124.html) | 0–60 mph is reported between 5.6 and about 6 s; braking and skidpad were measured on the 1.5T, not on this version | chassis, gearbox.final, dragArea, limiter, tyre, powerRpm |
| tahoe | [Car and Driver, 2017 4WD](https://news.yahoo.com/2017-chevrolet-tahoe-4wd-223600640.html) | The most complete source: one test of this very version gives all four figures | chassis, dragArea, limiter, tyre |
| traverse | [motor1](https://www.motor1.com/reviews/758588/2025-chevrolet-traverse-review/), [0-60specs](https://www.0-60specs.com/index.php/chevrolet/traverse-0-60-times) | 7.3 or 7.4 s, both after Car and Driver | chassis, gearbox, dragArea, limiter, tyre, powerRpm, torqueRpm, redline |
| equinox | [Consumer Reports](https://www.consumerreports.org/cars/suvs/2025-chevrolet-equinox-review-a3836012327) | 9.1 s; Motor Trend, quoted elsewhere, 9.2 s | chassis, gearbox, dragArea, limiter, tyre, powerRpm, redline |
| onix | [chevrolet.uz](https://www.chevrolet.uz/en/onix) | Power only; no mass and no test were found | chassis, mass, gearbox, dragArea, tyre, powerRpm, torqueRpm, redline, aids |
| cobalt | [auto.mail.ru](https://auto.mail.ru/catalog/chevrolet/cobalt/ii_restailing/sedan/), [autospot](https://autospot.ru/brands/chevrolet/cobalt/sedan/spec/weight/) | – | chassis, gearbox, dragArea, tyre, torque, redline, aids |
| damas | [auto-data](https://www.auto-data.net/en/daewoo-damas-0.8-i-38hp-16309), [auto.ru](https://auto.ru/catalog/cars/chevrolet/damas/23293581/23293622/specifications/) | The tests belong to the Daewoo Damas of 1991 to 2004 | chassis, gearbox, dragArea, tyre, redline, aids |
| captiva | [auto-data](https://www.auto-data.net/en/chevrolet-captiva-ii-1.5-turbo-149hp-cvt-45375), [drivearabia](https://drivearabia.com/carprices/uae/chevrolet/chevrolet-captiva/2024) | Torque 250 or 255 Nm, by market | chassis, gearbox, dragArea, tyre, powerRpm, redline |
| tracker | [auto-data](https://auto-data.net/en/chevrolet-tracker-2019-335t-ecotec-165hp-cvt-45302) | – | chassis, gearbox, dragArea, tyre, powerRpm, redline |
| monza | [made-in-china listing](https://m.made-in-china.com/product/1-5-L-Four-Door-Sedan-Gasoline-Cars-Monza-2076684595.html), [Wikipedia](https://en.wikipedia.org/wiki/Chevrolet_Monza_(China)) | Trade listings: low reliability | chassis, gearbox, dragArea, tyre, torque, powerRpm, redline |
| bmw-x5 | [auto-data](https://www.auto-data.net/en/bmw-x5-g05-40i-340hp-xdrive-steptronic-33264), [BMW press kit](https://press.bmwgroup.com/global/article/attachment/T0408159EN/574418) | 0–100 in 5.5 or 5.7 s | chassis, gearbox.final, dragArea, tyre |
| bmw-m2 | [Yahoo, 2023 test](https://autos.yahoo.com/2023-bmw-m2-adopts-potent-220100301.html), [Edmunds, manual](https://edmunds.com/car-news/2025-bmw-m2-manual-tested.html) | 0–60 mph from 3.9 to 4.3 s, by gearbox and tester | chassis, power, torque, gearbox.final, dragArea, tyre |
| bmw-m3-e36 | [auto-data](https://auto-data.net/en/bmw-m3-e36-3.2-321hp-46077) | – | chassis, dragArea, tyre, aids |
| amg-gt | [auto-data](https://auto-data.net/en/mercedes-benz-amg-gt-c190-4.0-v8-462hp-dct-20894), [paultan](https://paultan.org/research/mercedes-benz/amg-gt/c190/s-2015/) | 0–100 in 3.8 or 4.0 s | chassis, dragArea, tyre |
| mercedes-300-sl | [auto-data](https://www.auto-data.net/en/mercedes-benz-sl-coupe-w198-300-sl-215hp-41187), [ultimatecarpage](https://www.ultimatecarpage.com/spec/658/Mercedes-Benz-300-SL--Gullwing--Coupe.html) | Mass 1,215 to 1,500 kg by source | chassis, dragArea, tyre |
| g-class | [auto-data](https://www.auto-data.net/en/mercedes-benz-g-class-long-w463-facelift-2018-g-500-v8-422hp-4matic-9g-tronic-42382) | Mass 2,354 to 2,468 kg by source | chassis, gearbox, dragArea, tyre |

Gear ratios of GM 6T30, 9T50 and 6L80, of the ZF 8HP and of the Mercedes gearboxes come from searches for those gearboxes. That the
Gentra, Cobalt and Onix carry the 6T30 is an assumption. The ratios of the Damas are estimated.

## Adding a car

Write a profile, list every value without a source in `estimated`, add published tests to `published`, then run
`src/features/vehicles`: the trials compare the model with them.
