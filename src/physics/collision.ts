import { getCatalogPart } from '../data/catalog'
import { isInteriorKind, partScaleXYZ } from '../data/scale'
import { bodyProfile } from '../three/geometry'
import type { BodyConfig, CatalogPart, PlacedPart } from '../types'

const CONTACT_SLOP = 0.03

export interface CollisionHit {
  blocked: boolean
  reason: string | null
}

interface Aabb {
  min: [number, number, number]
  max: [number, number, number]
}

function halfExtents(part: PlacedPart, catalog: CatalogPart): [number, number, number] {
  const [sx, sy, sz] = partScaleXYZ(part)
  let hx = 0.16
  let hy = 0.12
  let hz = 0.16
  if (catalog.kind === 'rotor' || catalog.kind === 'tiltrotor' || catalog.kind === 'turbine') {
    hx = 0.2
    hy = 0.16
    hz = 0.2
  } else if (catalog.kind === 'edf') {
    hx = 0.36
    hy = 0.1
    hz = 0.14
  } else if (catalog.kind === 'cruise' || catalog.kind === 'piston') {
    hx = 0.2
    hy = 0.18
    hz = 0.28
  } else if (catalog.kind === 'wheel') {
    hx = 0.1
    hy = 0.32
    hz = 0.32
  } else if (catalog.kind === 'wing') {
    hx = ((part.spanM ?? catalog.defaultSpanM) * 0.5) * sx
    hy = 0.06 * sy
    hz = ((part.chordM ?? catalog.defaultChordM) * 0.5) * sz
    return [hx, hy, hz]
  } else if (catalog.kind === 'tail') {
    hx = 0.78
    hy = 0.24
    hz = 0.2
  } else if (catalog.kind === 'battery' || catalog.kind === 'fueltank') {
    hx = 0.22
    hy = 0.1
    hz = 0.32
  } else if (catalog.kind === 'generator') {
    hx = 0.18
    hy = 0.18
    hz = 0.3
  } else if (catalog.kind === 'seat') {
    hx = 0.24
    hy = 0.3
    hz = 0.26
  } else if (catalog.kind === 'dash') {
    hx = 0.42
    hy = 0.12
    hz = 0.14
  } else if (catalog.kind === 'console') {
    hx = 0.12
    hy = 0.12
    hz = 0.28
  } else if (catalog.kind === 'spoiler' || catalog.kind === 'taillight') {
    hx = 0.46
    hy = 0.12
    hz = 0.12
  } else if (catalog.kind === 'fender') {
    hx = 0.16
    hy = 0.22
    hz = 0.28
  } else if (catalog.kind === 'nose') {
    hx = 0.28
    hy = 0.16
    hz = 0.32
  }
  return [hx * sx, hy * sy, hz * sz]
}

function partAabb(part: PlacedPart): Aabb {
  const catalog = getCatalogPart(part.catalogId)
  const [hx, hy, hz] = halfExtents(part, catalog)
  const yaw = (part.rotation[1] * Math.PI) / 180
  const c = Math.abs(Math.cos(yaw))
  const s = Math.abs(Math.sin(yaw))
  const ex = hx * c + hz * s
  const ez = hx * s + hz * c
  return {
    min: [part.position[0] - ex, part.position[1] - hy, part.position[2] - ez],
    max: [part.position[0] + ex, part.position[1] + hy, part.position[2] + ez],
  }
}

function overlapDepth(a: Aabb, b: Aabb): number {
  const dx = Math.min(a.max[0], b.max[0]) - Math.max(a.min[0], b.min[0])
  const dy = Math.min(a.max[1], b.max[1]) - Math.max(a.min[1], b.min[1])
  const dz = Math.min(a.max[2], b.max[2]) - Math.max(a.min[2], b.min[2])
  if (dx <= CONTACT_SLOP || dy <= CONTACT_SLOP || dz <= CONTACT_SLOP) return 0
  return Math.min(dx, dy, dz)
}

export function pointInsideHull(
  body: BodyConfig,
  x: number,
  y: number,
  z: number,
  inset = 0.04,
): boolean {
  const t = z / body.length + 0.5
  if (t < 0.02 || t > 0.98) return false
  const station = bodyProfile(body, Math.min(0.98, Math.max(0.02, t)))
  const nx = x / Math.max(0.08, station.halfW - inset)
  const cy = (station.y0 + station.y1) * 0.5
  const hh = Math.max(0.08, (station.y1 - station.y0) * 0.5 - inset)
  const ny = (y - cy) / hh
  return nx * nx + ny * ny < 1
}

export function snapPlacementPoint(
  catalogId: string,
  point: [number, number, number],
  normal: [number, number, number],
): [number, number, number] {
  const catalog = getCatalogPart(catalogId)
  const inward = isInteriorKind(catalog.kind)
  const offset = inward ? -0.16 : 0.1
  return [
    point[0] + normal[0] * offset,
    Math.max(inward ? 0.28 : 0.12, point[1] + normal[1] * offset),
    point[2] + normal[2] * offset,
  ]
}

export function evaluatePlacement(
  body: BodyConfig,
  existing: PlacedPart[],
  candidates: PlacedPart[],
  ignoreIds: Set<string> = new Set(),
): CollisionHit {
  for (const candidate of candidates) {
    const catalog = getCatalogPart(candidate.catalogId)
    if (
      !isInteriorKind(catalog.kind) &&
      catalog.kind !== 'wheel' &&
      catalog.kind !== 'wing' &&
      pointInsideHull(body, candidate.position[0], candidate.position[1], candidate.position[2], 0.1)
    ) {
      return { blocked: true, reason: 'Blocked: inside chassis' }
    }

    const box = partAabb(candidate)
    for (const other of existing) {
      if (ignoreIds.has(other.instanceId) || other.instanceId === candidate.instanceId) continue
      if (candidate.mirrorGroup && other.mirrorGroup === candidate.mirrorGroup) continue
      const otherKind = getCatalogPart(other.catalogId).kind
      if (
        (catalog.kind === 'fender' && otherKind === 'wheel') ||
        (catalog.kind === 'wheel' && otherKind === 'fender')
      ) {
        continue
      }
      if (overlapDepth(box, partAabb(other)) > 0) {
        return {
          blocked: true,
          reason: `Blocked: overlaps ${getCatalogPart(other.catalogId).shortName}`,
        }
      }
    }
  }

  if (candidates.length === 2) {
    if (overlapDepth(partAabb(candidates[0]), partAabb(candidates[1])) > 0) {
      return {
        blocked: true,
        reason: `Blocked: overlaps ${getCatalogPart(candidates[1].catalogId).shortName}`,
      }
    }
  }

  return { blocked: false, reason: null }
}
