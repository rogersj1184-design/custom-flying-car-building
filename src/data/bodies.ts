import type { BodyConfig, BodyMaterial, BodyStyle } from '../types'

export const BODY_STYLES: { id: BodyStyle; name: string; blurb: string }[] = [
  { id: 'coupe', name: 'Sports Coupe', blurb: 'Low cabin, long hood, road-biased aero.' },
  { id: 'hatch', name: 'Compact Hatchback', blurb: 'Taller cabin and shorter rear deck.' },
  { id: 'teardrop', name: 'Aero Teardrop Pod', blurb: 'Minimum-drag loft for cruise efficiency.' },
  { id: 'buggy', name: 'Off-Road Buggy', blurb: 'High clearance, blunt nose, exposed stance.' },
]

export const BODY_MATERIALS: {
  id: BodyMaterial
  name: string
  densityNote: string
}[] = [
  { id: 'carbon', name: 'Carbon Fiber', densityNote: 'Lightest structure, lowest mass.' },
  { id: 'aluminum', name: 'Aluminum', densityNote: 'Balanced mass and stiffness.' },
  { id: 'steel', name: 'Steel', densityNote: 'Heaviest shell, highest structural mass.' },
]

export const DEFAULT_BODIES: Record<BodyStyle, BodyConfig> = {
  coupe: {
    style: 'coupe',
    length: 4.5,
    width: 1.92,
    height: 1.28,
    noseRake: 0.62,
    cabinHeight: 0.42,
    material: 'carbon',
  },
  hatch: {
    style: 'hatch',
    length: 4.15,
    width: 1.82,
    height: 1.48,
    noseRake: 0.4,
    cabinHeight: 0.58,
    material: 'aluminum',
  },
  teardrop: {
    style: 'teardrop',
    length: 4.7,
    width: 1.7,
    height: 1.22,
    noseRake: 0.78,
    cabinHeight: 0.36,
    material: 'carbon',
  },
  buggy: {
    style: 'buggy',
    length: 3.9,
    width: 1.88,
    height: 1.42,
    noseRake: 0.22,
    cabinHeight: 0.34,
    material: 'aluminum',
  },
}

export const STYLE_BASE_CD: Record<BodyStyle, number> = {
  coupe: 0.28,
  hatch: 0.33,
  teardrop: 0.19,
  buggy: 0.46,
}

export const MATERIAL_AREAL_KG_M2: Record<BodyMaterial, number> = {
  carbon: 9.2,
  aluminum: 14.5,
  steel: 22.0,
}

export const STYLE_INTERIOR_KG: Record<BodyStyle, number> = {
  coupe: 82,
  hatch: 96,
  teardrop: 64,
  buggy: 78,
}

export const STYLE_AREA_FACTOR: Record<BodyStyle, number> = {
  coupe: 0.78,
  hatch: 0.82,
  teardrop: 0.74,
  buggy: 0.8,
}
