"""Human walking and running as numbers: pelvis, legs, feet and arms over one stride (no Blender needed).

The sources, what was measured and what is an estimate are in docs/3d/HUMAN_GAIT.md. In short:
- stride length, cadence, step width and peak joint angles of running: Fukuchi et al. 2017 (28 runners at 2.5, 3.5 and
  4.5 m/s); joint angles at foot strike and toe-off: trunk-lean study PMC11809138 (2.5 m/s),
- walking joint angles at the main events and the 60/40 split: lower-limb walking pattern (see the document),
- the shape between those points, and the arms, were set by eye against the slow-motion videos named there.

How a stride is made. The stance foot is the truth: it rolls over heel, flat sole and ball while the ground carries it
back at exactly the clip's speed. The pelvis height follows from how far the stance knee is bent (walking) or from
the vertical forces of a bounce with a flight phase (running). The swing leg is given in joint angles that start
from the pose at toe-off and end in the pose at heel strike.

Conventions: x forward, z up, metres; phase 0 = this foot strikes the ground; angles in degrees, thigh forward,
knee bent, toes up and arm forward are positive.
"""
import math
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Leg:
    """Measured on the rig (rest pose, side view)."""

    thigh: float = 0.4582
    shank: float = 0.4438
    ankle_z: float = 0.1264
    ball_x: float = 0.1226  # ball joint ahead of the ankle
    ball_z: float = 0.042
    heel_x: float = 0.088  # back of the sole behind the ankle
    toe: float = 0.155  # ball joint to the tip of the sole
    hip_half: float = 0.0953
    # The rest shank leans: the ankle is this far (degrees) behind straight down, the foot is level then.
    rest_shank: float = -5.5


@dataclass(frozen=True)
class Gait:
    name: str
    speed: float
    frames: int  # at 60 per second
    stance: float  # share of the stride the foot is on the ground
    strike_x: float  # ankle ahead of the hip joint at foot strike
    pitch: tuple  # (phase, foot angle) while on the ground
    toe_bend: float  # largest bend of the toes while pushing off
    knee_swing: tuple  # (phase, angle) between toe-off and the next strike
    thigh_swing: tuple
    ankle_swing: tuple
    step_width: float  # between the ankles
    swing_out: float  # the swinging foot passes the standing one this much further out
    toe_out: float
    knee_stance: tuple = ()  # walking: (phase, angle) the pelvis height is fitted to
    knee_peak: float = 0.0  # running: bend of the knee in the middle of stance
    pelvis_yaw: float = 0.0
    pelvis_roll: float = 0.0
    pelvis_tilt: float = 0.0
    sway: float = 0.0
    surge: float = 0.0
    chest_yaw: float = 0.0
    chest_roll: float = 0.0
    lean: float = 0.0
    lean_nod: float = 0.0
    arm: dict = field(default_factory=dict)
    run: bool = False

    @property
    def period(self):
        return self.frames / 60

    @property
    def stride(self):
        return self.speed * self.period


def rad(a):
    return math.radians(a)


def spline(points, slope0=None, slope1=None):
    """Cubic through (x, y) points; without end slopes they follow the neighbours. Monotone between knots (no overshoot)."""
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    n = len(xs)
    d = [(ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) for i in range(n - 1)]
    m = [0.0] * n
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * (xs[i + 1] - xs[i]) + xs[i] - xs[i - 1], xs[i + 1] - xs[i] + 2 * (xs[i] - xs[i - 1])
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0] = d[0] if slope0 is None else slope0
    m[-1] = d[-1] if slope1 is None else slope1

    def at(x):
        i = 0
        while i < n - 2 and x > xs[i + 1]:
            i += 1
        h = xs[i + 1] - xs[i]
        t = min(1.0, max(0.0, (x - xs[i]) / h))
        return ((1 + 2 * t) * (1 - t) ** 2 * ys[i] + t * (1 - t) ** 2 * h * m[i]
                + t * t * (3 - 2 * t) * ys[i + 1] + t * t * (t - 1) * h * m[i + 1])

    return at


def wave(phase, amount, peak=0.0):
    """One swing per stride, largest at `peak`."""
    return amount * math.cos(2 * math.pi * (phase - peak))


class Stride:
    """One stride of a gait on a leg."""

    def __init__(self, gait, leg=Leg()):
        self.g, self.leg = gait, leg
        self.pitch = spline(gait.pitch, slope0=None, slope1=None)
        # The ball's place on the ground at foot strike, from where the ankle is then.
        ankle = self._ankle_from_ball(0.0, 0.0)
        self.ball0 = gait.strike_x + self.hip_x(0.0) - ankle[0]
        self.height = self._bounce() if gait.run else self._vault()
        self._swing()

    # ── Pelvis ──────────────────────────────────────────────────────────────────────────────────
    def yaw(self, p):
        """Pelvis turned toward this leg's side forward; largest as the foot lands."""
        return wave(p, self.g.pelvis_yaw, -0.02)

    def roll(self, p):
        """This side of the pelvis up (+): highest early in its stance, when the other side drops with the swinging leg."""
        return wave(p, self.g.pelvis_roll, 0.13)

    def hip_x(self, p):
        """Hip joint ahead of the pelvis centre line."""
        return self.leg.hip_half * math.sin(rad(self.yaw(p))) + self.surge(p)

    def surge(self, p):
        """The body runs a little ahead of its average place at double support and behind it in mid-stance."""
        return self.g.surge * math.sin(4 * math.pi * (p - (0.02 if self.g.run else 0.06)))

    def hip_drop(self, p):
        return self.leg.hip_half * math.sin(rad(self.roll(p)))

    def sideways(self, p):
        """Hip joint further out than the ankle: the leg slants inward and so reaches a little less far down."""
        return self.leg.hip_half + wave(p, self.g.sway, self.g.stance / 2) - self.side_at(p)

    # ── Foot on the ground ──────────────────────────────────────────────────────────────────────
    def toe_bend(self, p):
        """Toes stay flat while the heel rises, up to a limit; then the foot tips over the toes as well."""
        up = max(0.0, -self.pitch(p))
        limit = self.g.toe_bend
        return limit * (1 - math.exp(-up / limit)) if up else 0.0

    def _ankle_from_ball(self, p, ball_x):
        """Ankle for a sole whose ball stands (flat) at ball_x, while it rolls over heel or toes."""
        leg, pitch = self.leg, self.pitch(p)
        a = rad(pitch)
        if pitch >= 0:  # about the heel
            heel = ball_x - leg.ball_x - leg.heel_x
            x, z = leg.heel_x, leg.ankle_z
            return heel + x * math.cos(a) - z * math.sin(a), x * math.sin(a) + z * math.cos(a)
        tip = rad(-pitch - self.toe_bend(p))  # how far the toes themselves have tipped
        bx = ball_x + leg.toe * (1 - math.cos(tip)) + leg.ball_z * math.sin(tip)
        bz = leg.ball_z * math.cos(tip) + leg.toe * math.sin(tip)
        x, z = -leg.ball_x, leg.ankle_z - leg.ball_z
        return bx + x * math.cos(a) - z * math.sin(a), bz + x * math.sin(a) + z * math.cos(a)

    def ground_ankle(self, p):
        return self._ankle_from_ball(p, self.ball0 - self.g.stride * p)

    # ── Pelvis height ───────────────────────────────────────────────────────────────────────────
    def _reach(self, knee):
        a, b = self.leg.thigh, self.leg.shank
        return math.sqrt(a * a + b * b + 2 * a * b * math.cos(rad(knee)))

    def _height_for_knee(self, p, knee):
        """Pelvis centre height that bends the standing knee by `knee`."""
        x, z = self.ground_ankle(p)
        dx, dy = x - self.hip_x(p), self.sideways(p)
        return z + math.sqrt(max(1e-6, self._reach(knee) ** 2 - dx * dx - dy * dy)) - self.hip_drop(p)

    def _vault(self):
        """Walking: the smooth height (two equal waves per stride) closest to the wanted bend of the standing knee."""
        want = spline(self.g.knee_stance)
        first, last = self.g.knee_stance[0][0], self.g.knee_stance[-1][0]
        rows, values = [], []
        for i in range(81):
            p = first + (last - first) * i / 80
            rows.append([1, math.cos(4 * math.pi * p), math.sin(4 * math.pi * p), math.cos(8 * math.pi * p), math.sin(8 * math.pi * p)])
            values.append(self._height_for_knee(p, want(p)))
        c = least_squares(rows, values, ridge=0.02)
        self.fit = c
        return lambda p: (c[0] + c[1] * math.cos(4 * math.pi * p) + c[2] * math.sin(4 * math.pi * p)
                          + c[3] * math.cos(8 * math.pi * p) + c[4] * math.sin(8 * math.pi * p))

    def _bounce(self):
        """Running: free fall while in the air, one half-sine push per step on the ground (its impulse carries the weight)."""
        step, c = self.g.period / 2, self.g.stance * self.g.period
        push = 9.81 * math.pi / 2 * step / c  # largest acceleration from the ground

        def lifted(t):
            on = min(t, c)
            return push * c / math.pi * (on - c / math.pi * math.sin(math.pi * on / c)) + push * 2 * c / math.pi * (t - on)

        v0 = (9.81 * step * step / 2 - lifted(step)) / step

        def path(p):
            t = (p % 0.5) * 2 * step
            return v0 * t + lifted(t) - 9.81 * t * t / 2

        mid = self.g.stance / 2
        base = self._height_for_knee(mid, self.g.knee_peak) - path(mid)
        return lambda p: base + path(p)

    # ── Leg angles ──────────────────────────────────────────────────────────────────────────────
    def _solve(self, p, ankle):
        """Thigh and knee angle for an ankle position."""
        a, b = self.leg.thigh, self.leg.shank
        dx, dz = ankle[0] - self.hip_x(p), self.height(p) + self.hip_drop(p) - ankle[1]
        dz = math.hypot(dz, self.sideways(p))
        d = math.hypot(dx, dz)
        self.stretch = max(getattr(self, "stretch", 0.0), d / (a + b))
        d = min(d, (a + b) * 0.9995)
        knee = math.acos(max(-1.0, min(1.0, (d * d - a * a - b * b) / (2 * a * b))))
        thigh = math.atan2(dx, dz) + math.asin(b * math.sin(knee) / d)
        return math.degrees(thigh), math.degrees(knee)

    def ankle_angle(self, thigh, knee, pitch):
        """Foot against shank, 0 as when standing."""
        return pitch - (thigh - knee - self.leg.rest_shank)

    def _swing(self):
        g, s, e = self.g, self.g.stance, 0.004

        def stance_angles(p):
            thigh, knee = self._solve(p, self.ground_ankle(p))
            return thigh, knee, self.ankle_angle(thigh, knee, self.pitch(p))

        off, before = stance_angles(s), stance_angles(s - e)
        on, after = stance_angles(0.0), stance_angles(e)
        self.off, self.on = off, on
        curves = []
        for i, knots in enumerate((g.thigh_swing, g.knee_swing, g.ankle_swing)):
            points = [(s, off[i])] + list(knots) + [(1.0, on[i])]
            curves.append(spline(points, slope0=(off[i] - before[i]) / e, slope1=0.5 * (after[i] - on[i]) / e))
        self.swing = curves
        self.stance_angles = stance_angles

    def leg_at(self, p):
        """(ankle x, ankle z, foot pitch, toe bend, thigh, knee, ankle angle) relative to the pelvis centre and the ground."""
        p %= 1.0
        if p <= self.g.stance:
            x, z = self.ground_ankle(p)
            thigh, knee, ankle = self.stance_angles(p)
            return x, z, self.pitch(p), self.toe_bend(p), thigh, knee, ankle
        thigh, knee, ankle = (c(p) for c in self.swing)
        shank = thigh - knee
        x = self.hip_x(p) + self.leg.thigh * math.sin(rad(thigh)) + self.leg.shank * math.sin(rad(shank))
        down = self.leg.thigh * math.cos(rad(thigh)) + self.leg.shank * math.cos(rad(shank))
        z = self.height(p) + self.hip_drop(p) - math.sqrt(max(0.0, down * down - self.sideways(p) ** 2))
        relax = min(1.0, (p - self.g.stance) / 0.12)
        toe = self.toe_bend(self.g.stance) * (1 - relax * relax * (3 - 2 * relax))
        return x, z, ankle + shank - self.leg.rest_shank, toe, thigh, knee, ankle

    def side_at(self, p):
        """Ankle's distance out from the middle: feet land close to one line, the swinging one passes outside."""
        p %= 1.0
        out = self.g.step_width / 2
        if p > self.g.stance:
            out += self.g.swing_out * math.sin(math.pi * (p - self.g.stance) / (1 - self.g.stance)) ** 2
        return out

    def clearance(self, p):
        """Lowest point of the sole above the ground."""
        x, z, pitch, toe, *_ = self.leg_at(p)
        a, leg = rad(pitch), self.leg
        heel = z - leg.heel_x * math.sin(a) - leg.ankle_z * math.cos(a)
        ball_z = z + leg.ball_x * math.sin(a) - (leg.ankle_z - leg.ball_z) * math.cos(a)
        t = rad(pitch + toe)
        return min(heel, ball_z - leg.ball_z * math.cos(t), ball_z - leg.ball_z * math.cos(t) + leg.toe * math.sin(t))

    # ── Upper body ──────────────────────────────────────────────────────────────────────────────
    def body_at(self, p):
        """Everything above the legs for the phase of the LEFT foot. Angles in degrees; + yaw = left side forward."""
        g = self.g
        return {
            "z": self.height(p), "surge": self.surge(p),
            # Over the standing foot: left in the middle of the left stance.
            "sway": wave(p, g.sway, g.stance / 2),
            "yaw": self.yaw(p), "roll": self.roll(p),
            "tilt": g.pelvis_tilt,
            # The chest answers the pelvis: opposite, a moment later, leaning a touch over the standing leg.
            "chest_yaw": -wave(p, g.chest_yaw, 0.03),
            "chest_roll": -wave(p, g.chest_roll, g.stance / 2),
            "lean": g.lean + g.lean_nod * math.cos(4 * math.pi * (p - (0.17 if g.run else 0.06))),
        }

    def arm_at(self, p):
        """One arm for the phase of the foot on ITS side: forward when that leg is back."""
        a = self.g.arm
        c = -math.cos(2 * math.pi * (p - a["late"]))  # +1 = fully forward
        lag = -math.cos(2 * math.pi * (p - a["late"] - a["drag"]))
        ahead, behind = max(0.0, lag), max(0.0, -lag)
        speed = math.sin(2 * math.pi * (p - a["late"]))  # + while the arm swings forward
        elbow = a["elbow"] + a["elbow_front"] * ahead ** 1.3 + a["elbow_back"] * behind ** 1.3
        return {
            "shoulder": a["middle"] + a["swing"] * c,
            "out": a["out"] - a["cross"] * c,
            "elbow": elbow,
            "forearm_in": a["inward"] + a["inward_front"] * ahead,
            "wrist": -a["wrist"] * speed,
            "curl": a["curl"], "twist": a["twist"],
        }


def least_squares(rows, values, ridge=0.0):
    n = len(rows[0])
    m = [[sum(r[i] * r[j] for r in rows) + (ridge * len(rows) if i == j and i > 0 else 0.0) for j in range(n)] for i in range(n)]
    v = [sum(r[i] * y for r, y in zip(rows, values)) for i in range(n)]
    for i in range(n):
        k = max(range(i, n), key=lambda r: abs(m[r][i]))
        m[i], m[k], v[i], v[k] = m[k], m[i], v[k], v[i]
        for r in range(i + 1, n):
            f = m[r][i] / m[i][i]
            m[r] = [a - f * b for a, b in zip(m[r], m[i])]
            v[r] -= f * v[i]
    out = [0.0] * n
    for i in reversed(range(n)):
        out[i] = (v[i] - sum(m[i][j] * out[j] for j in range(i + 1, n))) / m[i][i]
    return out


WALK_ARM = dict(middle=-5, swing=21, late=0.04, drag=0.05, out=8, cross=3, elbow=20, elbow_front=22, elbow_back=-8,
                inward=4, inward_front=14, wrist=9, curl=27, twist=28)
RUN_ARM = dict(middle=-20, swing=31, late=0.02, drag=0.03, out=14, cross=5, elbow=84, elbow_front=18, elbow_back=6,
               inward=10, inward_front=16, wrist=5, curl=52, twist=12)

# Fitted so that the hip, knee and ankle follow the reference curves of docs/3d/HUMAN_GAIT.md on this leg while the
# stance foot stays put and the swinging sole clears the ground (remaining difference 2.0 to 3.6 degrees RMS).
GAITS = [
    Gait("Stroll", speed=0.9, frames=80, stance=0.65, strike_x=0.247,
         pitch=((0, 15), (0.04, 7.5), (0.085, 0), (0.363, 0), (0.464, -7.1), (0.554, -20.3), (0.605, -35), (0.65, -50.5)),
         toe_bend=45, knee_stance=((0.12, 17.6), (0.16, 14.9), (0.28, 8), (0.42, 5.9), (0.5, 9.9)),
         thigh_swing=((0.75, 8.2), (0.87, 25), (0.94, 23.9)),
         knee_swing=((0.745, 64), (0.83, 49.3), (0.92, 12.9), (0.975, 3.3)),
         ankle_swing=((0.72, -3.7), (0.82, 12), (0.92, -1.5)),
         step_width=0.115, swing_out=0.012, toe_out=7, pelvis_yaw=4, pelvis_roll=2.6, pelvis_tilt=2, sway=0.027,
         surge=0.006, chest_yaw=3, chest_roll=1.0, lean=2, lean_nod=0.6,
         arm={**WALK_ARM, "middle": -4, "swing": 12, "elbow": 16, "elbow_front": 12, "elbow_back": -5, "inward_front": 9, "wrist": 6}),
    Gait("Walk", speed=1.6, frames=60, stance=0.608, strike_x=0.310,
         pitch=((0, 21.6), (0.035, 9.9), (0.075, 0), (0.287, 0), (0.396, -6.1), (0.495, -19.7), (0.554, -36.2), (0.608, -62)),
         toe_bend=45, knee_stance=((0.11, 23.6), (0.14, 21.6), (0.25, 10.8), (0.38, 5.6), (0.46, 10.9)),
         thigh_swing=((0.72, 14.5), (0.85, 28), (0.93, 28.4)),
         knee_swing=((0.715, 70), (0.8, 57.1), (0.9, 17.7), (0.965, 3.4)),
         ankle_swing=((0.69, -7.4), (0.79, 9.2), (0.9, -0.2)),
         step_width=0.105, swing_out=0.014, toe_out=6, pelvis_yaw=6, pelvis_roll=3.6, pelvis_tilt=3, sway=0.02,
         surge=0.01, chest_yaw=5, chest_roll=1.4, lean=4, lean_nod=1.0, arm=WALK_ARM),
    Gait("Jog", speed=2.7, frames=44, stance=0.38, strike_x=0.170, knee_peak=38.8,
         pitch=((0, 14.4), (0.03, 6.4), (0.06, 0), (0.17, 0), (0.257, -13.5), (0.329, -29.2), (0.38, -45.2)),
         toe_bend=45,
         thigh_swing=((0.5, -13.4), (0.68, 26.6), (0.82, 38.9), (0.92, 36.2)),
         knee_swing=((0.5, 52.1), (0.64, 95.6), (0.78, 77.1), (0.92, 19.3)),
         ankle_swing=((0.44, -13.1), (0.58, -5.2), (0.75, 5.6), (0.9, 2)),
         step_width=0.095, swing_out=0.012, toe_out=6, pelvis_yaw=5, pelvis_roll=3.8, pelvis_tilt=6, sway=0.01,
         surge=0.006, chest_yaw=7, chest_roll=1.5, lean=7, lean_nod=1.2, run=True,
         arm={**RUN_ARM, "middle": -16, "swing": 24}),
    Gait("Run", speed=4.2, frames=40, stance=0.316, strike_x=0.2416, knee_peak=44.7,
         pitch=((0, 14.6), (0.025, 5.8), (0.055, 0), (0.13, 0), (0.2, -13.3), (0.267, -31.1), (0.316, -49.5)),
         toe_bend=45,
         thigh_swing=((0.43, -20.5), (0.62, 28.4), (0.77, 49.4), (0.89, 46.3)),
         knee_swing=((0.43, 46.9), (0.6, 115.8), (0.74, 90), (0.9, 28.3)),
         ankle_swing=((0.39, -18.2), (0.54, -5.5), (0.72, 1.1), (0.88, 4)),
         step_width=0.083, swing_out=0.012, toe_out=5, pelvis_yaw=7, pelvis_roll=4.4, pelvis_tilt=8, sway=0.008,
         surge=0.008, chest_yaw=8, chest_roll=1.8, lean=9, lean_nod=1.5, run=True, arm=RUN_ARM),
]


def report():
    for g in GAITS:
        s = Stride(g)
        print(f"== {g.name} {g.speed} m/s stride {g.stride:.2f} m, {120 / g.period:.0f} steps/min, ball0 {s.ball0:.3f}")
        rows = [s.leg_at(i / 200) for i in range(200)]
        for i in range(0, 200, 8):
            x, z, pitch, toe, thigh, knee, ankle = rows[i]
            print(f"{i / 200:.2f} thigh {thigh:6.1f} knee {knee:6.1f} ankle {ankle:6.1f} pitch {pitch:6.1f} toe {toe:5.1f} x {x:6.3f} z {z:.3f} pelvis {s.height(i / 200):.3f} clear {s.clearance(i / 200):.3f}")
        for n, k in (("thigh", 4), ("knee", 5), ("ankle", 6)):
            v = [r[k] for r in rows]
            print(f"  {n}: {min(v):.1f} @{v.index(min(v)) / 200} .. {max(v):.1f} @{v.index(max(v)) / 200}")
        h = [s.height(i / 200) for i in range(200)]
        c = [(s.clearance(i / 200), i / 200) for i in range(200) if i / 200 > g.stance + 0.03 and i < 194]
        print(f"  bob {(max(h) - min(h)) * 100:.1f} cm, highest at {h.index(max(h)) / 200}, leg stretch {s.stretch:.4f}, least clearance {min(c)[0] * 1000:.0f} mm at {min(c)[1]}")


if __name__ == "__main__":
    report()
