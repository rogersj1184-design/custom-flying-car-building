import { create } from 'zustand'
import { DEFAULT_BODIES } from '../data/bodies'
import { getCatalogPart } from '../data/catalog'
import { PRESETS, cloneBuild } from '../data/presets'
import { clampScale } from '../data/scale'
import { evaluatePlacement } from '../physics/collision'
import { downloadJson, loadSavedBuilds, persistSavedBuilds } from '../storage/builds'
import type {
  AppMode,
  BodyConfig,
  BodyMaterial,
  BodyStyle,
  FlightMode,
  PlacedPart,
  SavedBuildMeta,
  ShellMode,
  VehicleBuild,
} from '../types'

export interface PlacementPreview {
  catalogId: string
  position: [number, number, number]
  blocked: boolean
  reason: string | null
}

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function currentBuild(state: { buildName: string; body: BodyConfig; parts: PlacedPart[] }): VehicleBuild {
  return {
    version: 1,
    name: state.buildName,
    body: { ...state.body },
    parts: state.parts.map((part) => ({
      ...part,
      position: [...part.position] as [number, number, number],
      rotation: [...part.rotation] as [number, number, number],
      scaleX: part.scaleX ?? 1,
      scaleY: part.scaleY ?? 1,
      scaleZ: part.scaleZ ?? 1,
    })),
  }
}

interface VehicleStore {
  mode: AppMode
  body: BodyConfig
  parts: PlacedPart[]
  selectedPartId: string | null
  catalogId: string | null
  mirror: boolean
  showMarkers: boolean
  showBalance: boolean
  buildName: string
  saved: SavedBuildMeta[]
  flightMode: FlightMode
  cfdOpen: boolean
  shellMode: ShellMode
  preview: PlacementPreview | null
  placementNotice: string | null
  setMode: (mode: AppMode) => void
  setBodyStyle: (style: BodyStyle) => void
  patchBody: (patch: Partial<BodyConfig>) => void
  setMaterial: (material: BodyMaterial) => void
  setCatalogId: (id: string | null) => void
  setMirror: (mirror: boolean) => void
  setShowMarkers: (show: boolean) => void
  setShowBalance: (show: boolean) => void
  selectPart: (id: string | null) => void
  placePart: (catalogId: string, position: [number, number, number]) => void
  updatePart: (id: string, patch: Partial<PlacedPart>) => void
  deleteSelected: () => void
  loadPreset: (id: string) => void
  loadBuild: (build: VehicleBuild) => void
  setBuildName: (name: string) => void
  saveLocal: () => void
  deleteSaved: (id: string) => void
  exportJson: () => void
  setFlightMode: (mode: FlightMode) => void
  setCfdOpen: (open: boolean) => void
  setShellMode: (mode: ShellMode) => void
  setPreview: (preview: PlacementPreview | null) => void
  refreshSaved: () => void
}

function isCenterline(kind: string): boolean {
  return (
    kind === 'wing' ||
    kind === 'tail' ||
    kind === 'nose' ||
    kind === 'cowling' ||
    kind === 'spoiler' ||
    kind === 'armor' ||
    kind === 'taillight' ||
    kind === 'yoke' ||
    kind === 'dash' ||
    kind === 'console' ||
    kind === 'cabinlight'
  )
}

function makePlaced(
  catalogId: string,
  position: [number, number, number],
  group: string | undefined,
): PlacedPart {
  const catalog = getCatalogPart(catalogId)
  return {
    instanceId: uid(catalogId),
    catalogId,
    position,
    rotation: [0, 0, 0],
    mirrorGroup: group,
    spanM: catalog.kind === 'wing' ? catalog.defaultSpanM : undefined,
    chordM: catalog.kind === 'wing' ? catalog.defaultChordM : undefined,
    folded: catalog.foldable ? false : undefined,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1,
  }
}

const starter = cloneBuild(PRESETS[0].build)

export const useVehicleStore = create<VehicleStore>((set, get) => ({
  mode: 'garage',
  body: starter.body,
  parts: starter.parts,
  selectedPartId: null,
  catalogId: null,
  mirror: true,
  showMarkers: true,
  showBalance: true,
  buildName: starter.name,
  saved: [],
  flightMode: 'hover',
  cfdOpen: false,
  shellMode: 'solid',
  preview: null,
  placementNotice: null,
  setMode: (mode) => set({ mode, catalogId: mode === 'test' ? null : get().catalogId }),
  setBodyStyle: (style) =>
    set({
      body: { ...DEFAULT_BODIES[style], material: get().body.material },
    }),
  patchBody: (patch) => set({ body: { ...get().body, ...patch } }),
  setMaterial: (material) => set({ body: { ...get().body, material } }),
  setCatalogId: (id) =>
    set({
      catalogId: id,
      selectedPartId: id ? null : get().selectedPartId,
      preview: null,
      placementNotice: null,
    }),
  setMirror: (mirror) => set({ mirror }),
  setShowMarkers: (showMarkers) => set({ showMarkers }),
  setShowBalance: (showBalance) => set({ showBalance }),
  selectPart: (selectedPartId) => set({ selectedPartId, catalogId: selectedPartId ? null : get().catalogId }),
  placePart: (catalogId, position) => {
    const catalog = getCatalogPart(catalogId)
    const mirror = get().mirror && Math.abs(position[0]) > 0.08 && !isCenterline(catalog.kind)
    const group = mirror ? uid('mir') : undefined
    const next = [makePlaced(catalogId, position, group)]
    if (mirror) next.push(makePlaced(catalogId, [-position[0], position[1], position[2]], group))
    const hit = evaluatePlacement(get().body, get().parts, next)
    if (hit.blocked) {
      set({ placementNotice: hit.reason, preview: { catalogId, position, blocked: true, reason: hit.reason } })
      return
    }
    set({
      parts: [...get().parts, ...next],
      selectedPartId: next[0].instanceId,
      catalogId: null,
      preview: null,
      placementNotice: null,
    })
  },
  updatePart: (id, patch) => {
    const nextPatch: Partial<PlacedPart> = { ...patch }
    if (patch.scaleX !== undefined) nextPatch.scaleX = clampScale(patch.scaleX)
    if (patch.scaleY !== undefined) nextPatch.scaleY = clampScale(patch.scaleY)
    if (patch.scaleZ !== undefined) nextPatch.scaleZ = clampScale(patch.scaleZ)
    const parts = get().parts.map((part) => {
      if (part.instanceId !== id) {
        if (patch.spanM !== undefined || patch.chordM !== undefined || patch.folded !== undefined) {
          const selected = get().parts.find((item) => item.instanceId === id)
          if (selected && part.catalogId === selected.catalogId && getCatalogPart(part.catalogId).kind === 'wing') {
            return { ...part, ...patch }
          }
        }
        return part
      }
      return {
        ...part,
        ...nextPatch,
        position: nextPatch.position ?? part.position,
        rotation: nextPatch.rotation ?? part.rotation,
      }
    })
    const selected = parts.find((part) => part.instanceId === id)
    const moving =
      nextPatch.position !== undefined ||
      nextPatch.rotation !== undefined ||
      nextPatch.scaleX !== undefined ||
      nextPatch.scaleY !== undefined ||
      nextPatch.scaleZ !== undefined
    if (selected && moving) {
      const ignore = new Set<string>([selected.instanceId])
      const movers = [selected]
      if (selected.mirrorGroup) {
        for (const part of parts) {
          if (part.mirrorGroup === selected.mirrorGroup) {
            ignore.add(part.instanceId)
            if (part.instanceId !== selected.instanceId) {
              movers.push({
                ...part,
                position: nextPatch.position
                  ? [-selected.position[0], selected.position[1], selected.position[2]]
                  : part.position,
                rotation: nextPatch.rotation
                  ? [selected.rotation[0], -selected.rotation[1], -selected.rotation[2]]
                  : part.rotation,
                scaleX: selected.scaleX ?? 1,
                scaleY: selected.scaleY ?? 1,
                scaleZ: selected.scaleZ ?? 1,
              })
            }
          }
        }
      }
      const hit = evaluatePlacement(get().body, get().parts, movers, ignore)
      if (hit.blocked) {
        set({ placementNotice: hit.reason })
        return
      }
    }
    const syncMirror =
      selected?.mirrorGroup &&
      (nextPatch.position !== undefined ||
        nextPatch.rotation !== undefined ||
        nextPatch.scaleX !== undefined ||
        nextPatch.scaleY !== undefined ||
        nextPatch.scaleZ !== undefined)
    if (syncMirror && selected) {
      const mirrored = parts.map((part) =>
        part.mirrorGroup === selected.mirrorGroup && part.instanceId !== id
          ? {
              ...part,
              position: nextPatch.position
                ? ([-selected.position[0], selected.position[1], selected.position[2]] as [
                    number,
                    number,
                    number,
                  ])
                : part.position,
              rotation: nextPatch.rotation
                ? ([selected.rotation[0], -selected.rotation[1], -selected.rotation[2]] as [
                    number,
                    number,
                    number,
                  ])
                : part.rotation,
              scaleX: selected.scaleX ?? 1,
              scaleY: selected.scaleY ?? 1,
              scaleZ: selected.scaleZ ?? 1,
            }
          : part,
      )
      set({ parts: mirrored, placementNotice: null })
      return
    }
    set({ parts, placementNotice: null })
  },
  deleteSelected: () => {
    const id = get().selectedPartId
    if (!id) return
    const target = get().parts.find((part) => part.instanceId === id)
    set({
      parts: get().parts.filter((part) =>
        target?.mirrorGroup ? part.mirrorGroup !== target.mirrorGroup : part.instanceId !== id,
      ),
      selectedPartId: null,
    })
  },
  loadPreset: (id) => {
    const preset = PRESETS.find((item) => item.id === id)
    if (!preset) return
    const build = cloneBuild(preset.build)
    set({
      body: build.body,
      parts: build.parts,
      buildName: build.name,
      selectedPartId: null,
      catalogId: null,
    })
  },
  loadBuild: (build) =>
    set({
      body: { ...build.body },
      parts: cloneBuild(build).parts,
      buildName: build.name,
      selectedPartId: null,
      catalogId: null,
    }),
  setBuildName: (buildName) => set({ buildName }),
  saveLocal: () => {
    const state = get()
    const entry: SavedBuildMeta = {
      id: uid('save'),
      name: state.buildName,
      savedAt: new Date().toISOString(),
      build: currentBuild(state),
    }
    const saved = [entry, ...state.saved.filter((item) => item.name !== entry.name)].slice(0, 24)
    persistSavedBuilds(saved)
    set({ saved })
  },
  deleteSaved: (id) => {
    const saved = get().saved.filter((item) => item.id !== id)
    persistSavedBuilds(saved)
    set({ saved })
  },
  exportJson: () => downloadJson(currentBuild(get())),
  setFlightMode: (flightMode) => set({ flightMode }),
  setCfdOpen: (cfdOpen) => set({ cfdOpen }),
  setShellMode: (shellMode) => set({ shellMode }),
  setPreview: (preview) => set({ preview }),
  refreshSaved: () => set({ saved: loadSavedBuilds() }),
}))
