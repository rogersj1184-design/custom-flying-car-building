import type { PlacedPart } from '../types'

export const SCALE_MIN = 0.3
export const SCALE_MAX = 2.5

export function clampScale(value: number): number {
  if (!Number.isFinite(value)) return 1
  return Math.min(SCALE_MAX, Math.max(SCALE_MIN, value))
}

export function partScaleXYZ(part: PlacedPart): [number, number, number] {
  return [clampScale(part.scaleX ?? 1), clampScale(part.scaleY ?? 1), clampScale(part.scaleZ ?? 1)]
}

export function partUniformScale(part: PlacedPart): number {
  const [x, y, z] = partScaleXYZ(part)
  return (x + y + z) / 3
}

export function partVolumeScale(part: PlacedPart): number {
  const [x, y, z] = partScaleXYZ(part)
  return x * y * z
}

export function partAreaScale(part: PlacedPart): number {
  const [x, y, z] = partScaleXYZ(part)
  return (x * y + y * z + z * x) / 3
}

export function partDiskScale(part: PlacedPart): number {
  const [x, , z] = partScaleXYZ(part)
  const radial = (x + z) / 2
  return radial * radial
}

export function isInteriorKind(kind: string): boolean {
  return (
    kind === 'battery' ||
    kind === 'generator' ||
    kind === 'fueltank' ||
    kind === 'seat' ||
    kind === 'yoke' ||
    kind === 'dash' ||
    kind === 'console' ||
    kind === 'audio' ||
    kind === 'cabinlight'
  )
}

export function isBodyKind(kind: string): boolean {
  return (
    kind === 'wedge' ||
    kind === 'nose' ||
    kind === 'fender' ||
    kind === 'cowling' ||
    kind === 'intake' ||
    kind === 'spoiler' ||
    kind === 'armor' ||
    kind === 'exhaust' ||
    kind === 'headlight' ||
    kind === 'taillight'
  )
}
