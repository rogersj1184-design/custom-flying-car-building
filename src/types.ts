export type BodyStyle = 'coupe' | 'hatch' | 'teardrop' | 'buggy'
export type BodyMaterial = 'carbon' | 'aluminum' | 'steel'
export type PartCategory = 'propulsion' | 'energy' | 'road' | 'aero' | 'body' | 'interior'
export type ShellMode = 'solid' | 'xray' | 'cutaway'
export type EraTag = 'Current' | 'Near-Future'
export type AppMode = 'garage' | 'test'
export type FlightMode = 'hover' | 'cruise'
export type PartKind =
  | 'rotor'
  | 'tiltrotor'
  | 'edf'
  | 'cruise'
  | 'generator'
  | 'battery'
  | 'wheel'
  | 'wing'
  | 'tail'
  | 'parachute'
  | 'wedge'
  | 'nose'
  | 'fender'
  | 'cowling'
  | 'intake'
  | 'spoiler'
  | 'armor'
  | 'exhaust'
  | 'headlight'
  | 'taillight'
  | 'piston'
  | 'turbine'
  | 'fueltank'
  | 'seat'
  | 'yoke'
  | 'dash'
  | 'console'
  | 'audio'
  | 'cabinlight'

export interface BodyConfig {
  style: BodyStyle
  length: number
  width: number
  height: number
  noseRake: number
  cabinHeight: number
  material: BodyMaterial
}

export interface CatalogPart {
  id: string
  name: string
  shortName: string
  category: PartCategory
  era: EraTag
  kind: PartKind
  massKg: number
  maxThrustN: number
  continuousPowerKw: number
  peakPowerKw: number
  energyDensityWhKg: number
  diskDiameterM: number
  rotorCount: number
  tiltable: boolean
  cRateCont: number
  cRatePeak: number
  fuelEnergyKwh: number
  defaultSpanM: number
  defaultChordM: number
  foldable: boolean
  dragCd: number
  frontalAddM2: number
  thermalEfficiency: number
  description: string
}

export interface PlacedPart {
  instanceId: string
  catalogId: string
  position: [number, number, number]
  rotation: [number, number, number]
  mirrorGroup?: string
  spanM?: number
  chordM?: number
  folded?: boolean
  scaleX?: number
  scaleY?: number
  scaleZ?: number
}

export interface VehicleBuild {
  version: 1
  name: string
  body: BodyConfig
  parts: PlacedPart[]
}

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface StatusCheck {
  id: string
  level: 'ok' | 'warn' | 'fail'
  label: string
  detail: string
}

export interface EngineeringReport {
  bodyMassKg: number
  partsMassKg: number
  totalMassKg: number
  totalMassLb: number
  cd: number
  frontalAreaM2: number
  maxVerticalThrustN: number
  maxForwardThrustN: number
  twr: number
  cg: Vec3
  ct: Vec3
  cl: Vec3
  hasThrust: boolean
  hasLift: boolean
  diskAreaM2: number
  diskLoadingNm2: number
  hoverPowerKw: number
  continuousLiftPowerKw: number
  peakLiftPowerKw: number
  batteryEnergyKwh: number
  usableEnergyKwh: number
  generatorKw: number
  hoverTimeMin: number
  cruiseSpeedMs: number
  cruisePowerKw: number
  cruiseRangeMi: number
  roadRangeMi: number
  stallSpeedMs: number
  stallSpeedMph: number
  wingAreaM2: number
  wingSpanM: number
  batteryContKw: number
  batteryPeakKw: number
  wheelCount: number
  checks: StatusCheck[]
}

export interface SavedBuildMeta {
  id: string
  name: string
  savedAt: string
  build: VehicleBuild
}
