import type { SavedBuildMeta, VehicleBuild } from '../types'

const KEY = 'aerochassis-builds-v1'

function isBuild(value: unknown): value is VehicleBuild {
  if (!value || typeof value !== 'object') return false
  const build = value as VehicleBuild
  return build.version === 1 && !!build.body && Array.isArray(build.parts)
}

export function loadSavedBuilds(): SavedBuildMeta[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as SavedBuildMeta[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && typeof item.id === 'string' && isBuild(item.build))
  } catch {
    return []
  }
}

export function persistSavedBuilds(builds: SavedBuildMeta[]): void {
  localStorage.setItem(KEY, JSON.stringify(builds))
}

export function downloadJson(build: VehicleBuild): void {
  const blob = new Blob([JSON.stringify(build, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${slug(build.name)}.aerochassis.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function parseBuildJson(text: string): VehicleBuild {
  const parsed = JSON.parse(text) as unknown
  if (!isBuild(parsed)) {
    throw new Error('This file is not an AeroChassis build.')
  }
  return parsed
}

export function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'aerochassis-build'
}
