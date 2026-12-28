import { DEFAULT_BODIES } from './bodies'
import type { PlacedPart, VehicleBuild } from '../types'

function part(
  instanceId: string,
  catalogId: string,
  position: [number, number, number],
  extra?: Partial<PlacedPart>,
): PlacedPart {
  return {
    instanceId,
    catalogId,
    position,
    rotation: extra?.rotation ?? [0, 0, 0],
    mirrorGroup: extra?.mirrorGroup,
    spanM: extra?.spanM,
    chordM: extra?.chordM,
    folded: extra?.folded,
  }
}

export const PRESETS: { id: string; name: string; blurb: string; build: VehicleBuild }[] = [
  {
    id: 'quad-tilt',
    name: 'Quad-Tiltrotor Coupe',
    blurb: 'VTOL sports coupe with four tilting pods, silicon-anode packs, and hub wheels.',
    build: {
      version: 1,
      name: 'Quad-Tiltrotor Coupe',
      body: { ...DEFAULT_BODIES.coupe, material: 'carbon' },
      parts: [
        part('qt-pod-fl', 'joby-tiltrotor', [1.22, 1.02, 1.28], { mirrorGroup: 'qt-pod-f' }),
        part('qt-pod-fr', 'joby-tiltrotor', [-1.22, 1.02, 1.28], { mirrorGroup: 'qt-pod-f' }),
        part('qt-pod-rl', 'joby-tiltrotor', [1.22, 1.02, -1.22], { mirrorGroup: 'qt-pod-r' }),
        part('qt-pod-rr', 'joby-tiltrotor', [-1.22, 1.02, -1.22], { mirrorGroup: 'qt-pod-r' }),
        part('qt-bat-a', 'amprius-sion', [0.28, 0.5, 0.05], { mirrorGroup: 'qt-bat' }),
        part('qt-bat-b', 'amprius-sion', [-0.28, 0.5, 0.05], { mirrorGroup: 'qt-bat' }),
        part('qt-whl-fl', 'hub-wheel', [0.98, 0.32, 1.38], { mirrorGroup: 'qt-whl-f' }),
        part('qt-whl-fr', 'hub-wheel', [-0.98, 0.32, 1.38], { mirrorGroup: 'qt-whl-f' }),
        part('qt-whl-rl', 'hub-wheel', [0.98, 0.32, -1.32], { mirrorGroup: 'qt-whl-r' }),
        part('qt-whl-rr', 'hub-wheel', [-0.98, 0.32, -1.32], { mirrorGroup: 'qt-whl-r' }),
        part('qt-tail', 'tail', [0, 1.12, -2.05]),
      ],
    },
  },
  {
    id: 'fold-wing',
    name: 'Fold-Wing Roadable Car',
    blurb: 'Runway-capable hatch with folding wings, cruise motor, and NMC packs. TWR stays below 1.',
    build: {
      version: 1,
      name: 'Fold-Wing Roadable Car',
      body: { ...DEFAULT_BODIES.hatch, material: 'carbon', length: 4.35, width: 1.86 },
      parts: [
        part('fw-wing', 'fold-wing', [0, 0.92, 0.08], { spanM: 9.1, chordM: 1.42, folded: true }),
        part('fw-tail', 'tail', [0, 1.22, -1.95]),
        part('fw-motor', 'emrax-228', [0, 0.78, -2.12], { rotation: [0, 0, 0] }),
        part('fw-bat-a', 'nmc-811', [0.26, 0.52, -0.1], { mirrorGroup: 'fw-bat' }),
        part('fw-bat-b', 'nmc-811', [-0.26, 0.52, -0.1], { mirrorGroup: 'fw-bat' }),
        part('fw-bat-c', 'nmc-811', [0, 0.52, 0.55]),
        part('fw-whl-fl', 'hub-wheel', [0.96, 0.32, 1.32], { mirrorGroup: 'fw-whl-f' }),
        part('fw-whl-fr', 'hub-wheel', [-0.96, 0.32, 1.32], { mirrorGroup: 'fw-whl-f' }),
        part('fw-whl-rl', 'hub-wheel', [0.96, 0.32, -1.28], { mirrorGroup: 'fw-whl-r' }),
        part('fw-whl-rr', 'hub-wheel', [-0.96, 0.32, -1.28], { mirrorGroup: 'fw-whl-r' }),
        part('fw-brs', 'brs', [0, 1.18, -0.35]),
      ],
    },
  },
  {
    id: 'edf-pod',
    name: 'Ducted-Fan Aero Pod',
    blurb: 'Light teardrop with vectorable EDF banks and a near-future solid-state pack.',
    build: {
      version: 1,
      name: 'Ducted-Fan Aero Pod',
      body: { ...DEFAULT_BODIES.teardrop, material: 'carbon', width: 1.62, height: 1.16 },
      parts: [
        part('edf-fl', 'lilium-edf', [0.92, 0.78, 1.05], { mirrorGroup: 'edf-f' }),
        part('edf-fr', 'lilium-edf', [-0.92, 0.78, 1.05], { mirrorGroup: 'edf-f' }),
        part('edf-ml', 'lilium-edf', [0.98, 0.78, 0.05], { mirrorGroup: 'edf-m' }),
        part('edf-mr', 'lilium-edf', [-0.98, 0.78, 0.05], { mirrorGroup: 'edf-m' }),
        part('edf-rl', 'lilium-edf', [0.92, 0.78, -1.05], { mirrorGroup: 'edf-r' }),
        part('edf-rr', 'lilium-edf', [-0.92, 0.78, -1.05], { mirrorGroup: 'edf-r' }),
        part('edf-bat-a', 'solid-state', [0.22, 0.48, 0.18], { mirrorGroup: 'edf-bat' }),
        part('edf-bat-b', 'solid-state', [-0.22, 0.48, 0.18], { mirrorGroup: 'edf-bat' }),
        part('edf-bat-c', 'solid-state', [0, 0.48, -0.42]),
        part('edf-whl-fl', 'hub-wheel', [0.86, 0.32, 1.22], { mirrorGroup: 'edf-whl-f' }),
        part('edf-whl-fr', 'hub-wheel', [-0.86, 0.32, 1.22], { mirrorGroup: 'edf-whl-f' }),
        part('edf-whl-rl', 'hub-wheel', [0.86, 0.32, -1.18], { mirrorGroup: 'edf-whl-r' }),
        part('edf-whl-rr', 'hub-wheel', [-0.86, 0.32, -1.18], { mirrorGroup: 'edf-whl-r' }),
      ],
    },
  },
]

export function cloneBuild(build: VehicleBuild): VehicleBuild {
  return {
    version: 1,
    name: build.name,
    body: { ...build.body },
    parts: build.parts.map((item) => ({
      ...item,
      position: [...item.position] as [number, number, number],
      rotation: [...item.rotation] as [number, number, number],
      scaleX: item.scaleX ?? 1,
      scaleY: item.scaleY ?? 1,
      scaleZ: item.scaleZ ?? 1,
    })),
  }
}
