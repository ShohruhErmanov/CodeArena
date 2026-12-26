# Driving through the seasons

The season alone changes little. What changes driving is the weather on the road, and which tyres are fitted.

| Season | Tyres | Typical in Tashkent's report | What the driver notices |
|---|---|---|---|
| Spring, autumn | summer | rain, wet roads | Longer stops, early ABS, spray; deep water at speed floats the car |
| Summer | summer | dry | Full grip, black marks |
| Winter | winter | snow, slush, frost | Two to five times the braking distance, wheelspin when pulling away |

**Winter tyres from December to February are an assumption** (`tyresOf`); no rule for Uzbekistan was found. Snow in April therefore
meets summer tyres, and ice in autumn is the most slippery case there is.

## Trying it

The weather badge has a button "Try other weather and seasons": dry, overcast, light and heavy rain, fog, snow, heavy snow, slush, black ice, and
a season. The badge then says "trial"; nothing is stored, and "Tashkent now" and "Today's" return to the measured weather and the real
calendar. The values are invented typical ones (`weather/scenarios.ts`).

## The same road in every weather

Measured in the model on 2026-12-26: Gentra with its aids, the same street from several starting points. 50–0 km/h is the mean, with the
worst place after it where the road is patchy.

| Weather | 50–0 km/h, m | 0–50 km/h, s | Mean street grip |
|---|---|---|---|
| Summer, clear | 11.2 | 4.2 | 1.00 |
| Spring, light rain | 13.4 | 4.4 | 0.82 |
| Autumn, heavy rain | 13.4 | 4.4 | 0.82 |
| Autumn, fog | 12.3 | 4.3 | 0.91 |
| Winter, clear | 11.8 | 4.3 | 0.94 |
| Winter, snow | 18.3 (22.5) | 5.8 | 0.58 |
| Winter, slush | 20.4 (26.5) | 6.9 | 0.54 |
| Winter, heavy snow | 28.4 (33.2) | 10.4 | 0.36 |
| Winter, ice | 50.5 (65.4) | 19.8 | 0.31 |
| Autumn, ice, summer tyres | 56.4 (73.7) | 28.3 | 0.29 |

Light and heavy rain differ only at higher speed, when tyres begin to float: from 50 km/h both are simply wet.

**Against tests:** tyre tests found by the search give 50–0 km/h on packed snow as 27.1 m with the best winter tyre and 51.1 m with a summer
tyre. The model's 28.4 m in heavy snow is close to the first. Ordinary snow stops sooner here because traffic has cleared part of the road.

## Traffic

AI drivers take the same share of the grip as on a dry road: accelerations in proportion to the grip, speeds in proportion to its root, longer
time gaps (`simulation/roadState.ts`). In fog and heavy snow they also keep to a speed at which they can stop in half of what they see.

| Weather | Fastest AI car seen in the browser, km/h | Less than dry |
|---|---|---|
| Dry | 54 | – |
| Heavy rain | 50 | 7 % |
| Heavy snow | 24–26 | 52–56 % |
| Ice | 23–29 | 46–57 % |

For comparison, the FHWA's page on [road weather](https://ops.fhwa.dot.gov/weather/roadimpact.htm) (read as a search extract) reports 10 to 25 %
lower speeds on wet and 30 to 40 % on snowy or slushy arterials with signals. The model's drivers are therefore a little too quick in rain and
more careful than that in heavy snow, where sight limits them too. Ordinary snow (grip 0.58) gives 24 % by the rule. The rule is a model; it
was not fitted to those figures.
