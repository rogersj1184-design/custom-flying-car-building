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
- Place catalog hardware by click or drag, mirror left/right, inspect specs, and delete parts.
- Load Quad-Tiltrotor Coupe, Fold-Wing Roadable Car, or Ducted-Fan Aero Pod.
- Watch mass, TWR, CG/CT/CL, disk loading, hover power, hover time, cruise range, road range, and stall speed update live.
- Drive and fly with keyboard or touch controls. Battery SOC follows power draw. TWR below 1 cannot hover.
- Export STL or OBJ for SimScale or OpenFOAM, and save or load builds as JSON or localStorage.

## Controls

- Garage: orbit the vehicle, select catalog parts, click the body to snap.
- Test, desktop: `W`/`S` throttle and brake, `A`/`D` steer or roll, `I`/`K` pitch, `Q`/`E` yaw, `T` hover/cruise tilt, `Backspace` reset.
- Test, mobile: throttle slider, steering pad, hover/cruise toggle.
