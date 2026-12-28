# AeroChassis

AeroChassis is a browser-based 3D flying-car and eVTOL custom builder. Shape a chassis, snap real and near-future hardware onto the body, read live first-order aerospace numbers, then drive and fly the same vehicle on a test airfield.

## Run

```bash
npm install
npm run dev
```

```bash
npm run build
```

## What you can do

- Pick Sports Coupe, Compact Hatchback, Aero Teardrop Pod, or Off-Road Buggy and reshape length, width, height, nose rake, cabin height, and material.
- Place catalog hardware, modular Body parts, Interior cabin parts, and fueled propulsion by click or drag onto the chassis or onto other parts. Mirror left/right, inspect specs, and delete parts.
- Collision blocking refuses overlapping placement and shows a red preview with the reason. Interior and bay parts can sit inside the hull; use Solid, X-Ray, or Cutaway to work on the cabin.
- Resize any placed part with uniform Scale and X/Y/Z stretch sliders, and angle panels with Pitch, Yaw, and Roll.
- Watch the always-visible T/W meter for takeoff status. Underpowered builds stay grounded; borderline T/W only hops in ground effect. Avgas/Jet-A tanks give much longer flight time than batteries of the same mass.
- Toggle Balance to see through-shell Center of Gravity and Center of Thrust markers, plus a Balanced / Nose-heavy / Tail-heavy cue with offset in cm.
- Load Quad-Tiltrotor Coupe, Fold-Wing Roadable Car, or Ducted-Fan Aero Pod.
- Watch mass, TWR, CG/CT/CL, disk loading, hover power, hover time, cruise range, road range, and stall speed update live.
- Drive and fly with keyboard or touch controls. Battery SOC follows power draw. TWR below 1 cannot hover.
- Export STL or OBJ for SimScale or OpenFOAM, and save or load builds as JSON or localStorage.

## Controls

- Garage: orbit the vehicle, select catalog parts, click the body to snap.
- Test, desktop: `W`/`S` throttle and brake, `A`/`D` steer or roll, `I`/`K` pitch, `Q`/`E` yaw, `T` hover/cruise tilt, `Backspace` reset.
- Test, mobile: throttle slider, steering pad, hover/cruise toggle.
