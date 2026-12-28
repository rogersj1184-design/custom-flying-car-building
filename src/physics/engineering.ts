import {
  MATERIAL_AREAL_KG_M2,
  STYLE_AREA_FACTOR,
  STYLE_BASE_CD,
  STYLE_INTERIOR_KG,
} from '../data/bodies'
import { getCatalogPart } from '../data/catalog'
import { partAreaScale, partDiskScale, partScaleXYZ, partVolumeScale } from '../data/scale'
import type {
  BodyConfig,
  EngineeringReport,
  PlacedPart,
  StatusCheck,
  Vec3,
} from '../types'

export const G = 9.80665
export const RHO = 1.225
export const KG_TO_LB = 2.2046226218
export const MS_TO_MPH = 2.2369362921
export const M_TO_MI = 0.000621371192

const USABLE_SOC = 0.85
const MOTOR_ETA = 0.88
const PROP_ETA = 0.78
const ROAD_ETA = 0.84
const CRR = 0.012
const CL_MAX = 1.45
const OSWALD = 0.8

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function bodySurfaceAreaM2(body: BodyConfig): number {
  const box = 2 * (body.length * body.width + body.length * body.height + body.width * body.height)
  return box * STYLE_AREA_FACTOR[body.style]
}

export function bodyMassKg(body: BodyConfig): number {
  return bodySurfaceAreaM2(body) * MATERIAL_AREAL_KG_M2[body.material] + STYLE_INTERIOR_KG[body.style]
}

export function frontalAreaM2(body: BodyConfig, parts: PlacedPart[] = []): number {
  let area = body.width * body.height * 0.82
  for (const part of parts) {
    const catalog = getCatalogPart(part.catalogId)
    area += catalog.frontalAddM2 * partAreaScale(part)
  }
  return area
}

export function wingAreaM2(part: PlacedPart): number {
  const catalog = getCatalogPart(part.catalogId)
  if (catalog.kind !== 'wing') return 0
  const span = part.spanM ?? catalog.defaultSpanM
  const chord = part.chordM ?? catalog.defaultChordM
  const [scaleX, , scaleZ] = partScaleXYZ(part)
  return span * chord * scaleX * scaleZ
}

export function partMassKg(part: PlacedPart): number {
  const catalog = getCatalogPart(part.catalogId)
  const volume = partVolumeScale(part)
  if (catalog.kind === 'wing') {
    const area = wingAreaM2(part)
    const areal = catalog.foldable ? 8.4 : 7.2
    const [, scaleY] = partScaleXYZ(part)
    return Math.max(12, area * areal) * scaleY
  }
  return catalog.massKg * volume
}

export function estimateCd(body: BodyConfig, parts: PlacedPart[]): number {
  let cd = STYLE_BASE_CD[body.style]
  cd += (body.cabinHeight - 0.45) * 0.09
  cd -= body.noseRake * 0.045
  cd += Math.max(0, body.width / body.length - 0.4) * 0.16
  cd += Math.max(0, 3.6 / body.length - 1) * 0.03

  for (const part of parts) {
    const catalog = getCatalogPart(part.catalogId)
    if (catalog.kind === 'rotor' || catalog.kind === 'tiltrotor') cd += 0.011
    else if (catalog.kind === 'edf') cd += 0.007
    else if (catalog.kind === 'cruise' || catalog.kind === 'piston') cd += 0.01
    else if (catalog.kind === 'turbine') cd += 0.011
    else if (catalog.kind === 'wheel') cd += 0.006
    else if (catalog.kind === 'wing') cd += part.folded ? 0.012 : 0.008
    else if (catalog.kind === 'tail') cd += 0.006
    else if (catalog.kind === 'parachute') cd += 0.004
    else if (catalog.kind === 'generator') cd += 0.008
    else if (catalog.dragCd !== 0) cd += catalog.dragCd * partAreaScale(part)
  }

  return clamp(cd, 0.16, 0.92)
}

export function bodyCg(body: BodyConfig): Vec3 {
  const noseBias = body.style === 'teardrop' ? 0.02 : body.style === 'buggy' ? -0.04 : 0.01
  return {
    x: 0,
    y: 0.38 + body.height * 0.28 + body.cabinHeight * 0.08,
    z: body.length * noseBias,
  }
}

function emptyVec(): Vec3 {
  return { x: 0, y: 0, z: 0 }
}

function addWeighted(acc: Vec3, pos: [number, number, number], w: number): void {
  acc.x += pos[0] * w
  acc.y += pos[1] * w
  acc.z += pos[2] * w
}

function divide(acc: Vec3, w: number): Vec3 {
  if (w <= 1e-9) return emptyVec()
  return { x: acc.x / w, y: acc.y / w, z: acc.z / w }
}

export function figureOfMerit(kind: string): number {
  if (kind === 'edf') return 0.58
  if (kind === 'tiltrotor') return 0.74
  if (kind === 'turbine') return 0.66
  return 0.7
}

export function usableFuelKwh(part: PlacedPart): number {
  const catalog = getCatalogPart(part.catalogId)
  if (catalog.fuelEnergyKwh <= 0) return 0
  const chemicalOrStored = catalog.fuelEnergyKwh * partVolumeScale(part)
  if (catalog.thermalEfficiency > 0 && catalog.thermalEfficiency < 1) {
    return chemicalOrStored * catalog.thermalEfficiency
  }
  return chemicalOrStored
}

export function takeoffReadiness(twr: number): {
  id: 'grounded' | 'marginal' | 'ready'
  label: string
} {
  if (twr >= 1.12) return { id: 'ready', label: 'Ready for Takeoff' }
  if (twr >= 0.95) return { id: 'marginal', label: 'Marginal / Low-Hop Only' }
  return { id: 'grounded', label: 'Grounded / Underpowered' }
}

export function balanceCue(report: EngineeringReport): {
  id: 'balanced' | 'nose' | 'tail' | 'none'
  label: string
  offsetCm: number
} {
  if (!report.hasThrust) {
    return { id: 'none', label: 'No thrust', offsetCm: 0 }
  }
  const longitudinalCm = (report.cg.z - report.ct.z) * 100
  const lateralCm = (report.cg.x - report.ct.x) * 100
  const offsetCm = Math.hypot(longitudinalCm, lateralCm)
  if (Math.abs(longitudinalCm) < 3 && Math.abs(lateralCm) < 3) {
    return { id: 'balanced', label: 'Balanced', offsetCm }
  }
  if (longitudinalCm >= 0) {
    return { id: 'nose', label: 'Nose-heavy', offsetCm: Math.abs(longitudinalCm) }
  }
  return { id: 'tail', label: 'Tail-heavy', offsetCm: Math.abs(longitudinalCm) }
}

export function diskAreaForPart(part: PlacedPart): number {
  const catalog = getCatalogPart(part.catalogId)
  if (catalog.diskDiameterM <= 0 || catalog.rotorCount <= 0) return 0
  if (
    catalog.kind !== 'rotor' &&
    catalog.kind !== 'tiltrotor' &&
    catalog.kind !== 'edf' &&
    catalog.kind !== 'turbine'
  ) {
    return 0
  }
  const r = catalog.diskDiameterM / 2
  return Math.PI * r * r * catalog.rotorCount * partDiskScale(part)
}

export function hoverElectricalPowerW(thrustN: number, areaM2: number, fm: number): number {
  if (thrustN <= 0 || areaM2 <= 1e-6) return 0
  const ideal = thrustN ** 1.5 / Math.sqrt(2 * RHO * areaM2)
  return ideal / fm / MOTOR_ETA
}

export function analyzeVehicle(body: BodyConfig, parts: PlacedPart[]): EngineeringReport {
  const bodyMass = bodyMassKg(body)
  const partsMass = parts.reduce((sum, part) => sum + partMassKg(part), 0)
  const totalMassKg = bodyMass + partsMass
  const weightN = totalMassKg * G
  const cd = estimateCd(body, parts)
  const frontal = frontalAreaM2(body, parts)

  const cgAcc = emptyVec()
  addWeighted(cgAcc, [bodyCg(body).x, bodyCg(body).y, bodyCg(body).z], bodyMass)
  for (const part of parts) {
    addWeighted(cgAcc, part.position, partMassKg(part))
  }
  const cg = divide(cgAcc, totalMassKg)

  let maxVerticalThrustN = 0
  let maxForwardThrustN = 0
  let continuousLiftPowerKw = 0
  let peakLiftPowerKw = 0
  let diskAreaM2 = 0
  let batteryEnergyKwh = 0
  let batteryContKw = 0
  let batteryPeakKw = 0
  let generatorKw = 0
  let fuelEnergyKwh = 0
  let wheelCount = 0
  let wingArea = 0
  let wingSpan = 0
  const ctAcc = emptyVec()
  const clAcc = emptyVec()
  let ctWeight = 0
  let clWeight = 0
  const liftUnits: { thrustN: number; area: number; fm: number }[] = []

  for (const part of parts) {
    const catalog = getCatalogPart(part.catalogId)
    if (catalog.kind === 'wheel') wheelCount += 1
    if (catalog.kind === 'battery') {
      const kwh = (catalog.massKg * catalog.energyDensityWhKg) / 1000
      batteryEnergyKwh += kwh
      batteryContKw += kwh * catalog.cRateCont
      batteryPeakKw += kwh * catalog.cRatePeak
    }
    if (catalog.kind === 'generator') {
      generatorKw += catalog.continuousPowerKw
      fuelEnergyKwh += usableFuelKwh(part)
    }
    if (catalog.kind === 'fueltank') {
      fuelEnergyKwh += usableFuelKwh(part)
    }
    if (catalog.kind === 'wing') {
      const area = wingAreaM2(part)
      wingArea += area
      wingSpan = Math.max(wingSpan, part.spanM ?? catalog.defaultSpanM)
      addWeighted(clAcc, part.position, area)
      clWeight += area
    }
    if (catalog.kind === 'cruise' || catalog.kind === 'piston') {
      maxForwardThrustN += catalog.maxThrustN
    }
    if (
      catalog.kind === 'rotor' ||
      catalog.kind === 'tiltrotor' ||
      catalog.kind === 'edf' ||
      catalog.kind === 'turbine'
    ) {
      maxVerticalThrustN += catalog.maxThrustN
      continuousLiftPowerKw += catalog.continuousPowerKw
      peakLiftPowerKw += catalog.peakPowerKw
      const area = diskAreaForPart(part)
      diskAreaM2 += area
      liftUnits.push({ thrustN: catalog.maxThrustN, area, fm: figureOfMerit(catalog.kind) })
      addWeighted(ctAcc, part.position, catalog.maxThrustN)
      ctWeight += catalog.maxThrustN
      if (catalog.kind === 'tiltrotor' || catalog.kind === 'edf' || catalog.kind === 'turbine') {
        maxForwardThrustN += catalog.maxThrustN * 0.92
      }
    }
  }

  const ct = ctWeight > 0 ? divide(ctAcc, ctWeight) : { ...cg }
  const cl = clWeight > 0 ? divide(clAcc, clWeight) : { x: 0, y: cg.y, z: cg.z }
  const twr = weightN > 0 ? maxVerticalThrustN / weightN : 0
  const diskLoadingNm2 = diskAreaM2 > 0 ? weightN / diskAreaM2 : 0

  let hoverPowerW = 0
  if (liftUnits.length > 0 && weightN > 0) {
    const thrustSum = liftUnits.reduce((s, u) => s + u.thrustN, 0)
    for (const unit of liftUnits) {
      const share = thrustSum > 0 ? unit.thrustN / thrustSum : 0
      hoverPowerW += hoverElectricalPowerW(weightN * share, unit.area, unit.fm)
    }
  }

  const hoverPowerKw = hoverPowerW / 1000
  const usableBatteryKwh = batteryEnergyKwh * USABLE_SOC
  const usableEnergyKwh = usableBatteryKwh + fuelEnergyKwh
  const netHoverKw = Math.max(0.15, hoverPowerKw - generatorKw)
  const hoverTimeMin =
    hoverPowerKw > 0 && usableEnergyKwh > 0 ? (usableEnergyKwh / netHoverKw) * 60 : 0

  const hasWings = wingArea > 0.4
  const stallSpeedMs = hasWings ? Math.sqrt((2 * weightN) / (RHO * wingArea * CL_MAX)) : 0
  const cruiseSpeedMs = hasWings
    ? clamp(Math.max(stallSpeedMs * 1.35, 32), 28, 62)
    : maxForwardThrustN > 0
      ? 28
      : 0

  let cruisePowerKw = 0
  if (cruiseSpeedMs > 0) {
    const q = 0.5 * RHO * cruiseSpeedMs * cruiseSpeedMs
    const parasite = q * cd * frontal
    let induced = 0
    if (hasWings) {
      const clCruise = weightN / (q * wingArea)
      const ar = wingSpan > 0 ? (wingSpan * wingSpan) / wingArea : 6
      const cdi = (clCruise * clCruise) / (Math.PI * Math.max(ar, 3) * OSWALD)
      induced = q * wingArea * cdi
    } else {
      const inducedPowerW = hoverPowerW * 0.38
      induced = (inducedPowerW * PROP_ETA * MOTOR_ETA) / Math.max(cruiseSpeedMs, 1)
    }
    const drag = parasite + induced
    const aeroKw = (drag * cruiseSpeedMs) / PROP_ETA / MOTOR_ETA / 1000
    cruisePowerKw = hasWings ? aeroKw : aeroKw + hoverPowerKw * 0.12
  }

  const cruiseRangeMi =
    cruisePowerKw > 0.2 && usableEnergyKwh > 0
      ? (usableEnergyKwh / Math.max(0.2, cruisePowerKw - generatorKw * 0.35)) *
        cruiseSpeedMs *
        MS_TO_MPH
      : 0

  const roadSpeed = 24.6
  const roadDrag = 0.5 * RHO * roadSpeed * roadSpeed * cd * frontal
  const roadRoll = CRR * weightN
  const roadPowerKw = wheelCount >= 2 ? ((roadDrag + roadRoll) * roadSpeed) / ROAD_ETA / 1000 : 0
  const roadRangeMi =
    roadPowerKw > 0.2 && usableBatteryKwh > 0
      ? (usableBatteryKwh / roadPowerKw) * roadSpeed * MS_TO_MPH
      : 0

  const checks: StatusCheck[] = []
  if (parts.length === 0) {
    checks.push({
      id: 'empty',
      level: 'warn',
      label: 'No hardware placed',
      detail: 'Add propulsion, energy, and wheels or wings before a test flight.',
    })
  }
  if (maxVerticalThrustN <= 0 && maxForwardThrustN <= 0) {
    checks.push({
      id: 'no-thrust',
      level: 'fail',
      label: 'No thrust source',
      detail: 'Vertical or cruise propulsion is required to leave the ground.',
    })
  } else if (twr >= 1.15) {
    checks.push({
      id: 'twr',
      level: 'ok',
      label: `TWR ${twr.toFixed(2)} supports VTOL`,
      detail: 'Vertical thrust exceeds weight with a healthy hover margin.',
    })
  } else if (twr >= 1) {
    checks.push({
      id: 'twr',
      level: 'warn',
      label: `TWR ${twr.toFixed(2)} is a marginal hover`,
      detail: 'Vertical takeoff is possible, but gusts or CG offset will eat the margin.',
    })
  } else if (hasWings && maxForwardThrustN > 0) {
    checks.push({
      id: 'twr',
      level: 'warn',
      label: `TWR ${twr.toFixed(2)} — runway takeoff required`,
      detail: 'The vehicle cannot hover. Accelerate on the runway until wing lift exceeds weight.',
    })
  } else {
    checks.push({
      id: 'twr',
      level: 'fail',
      label: `TWR ${twr.toFixed(2)} cannot hover or wing-takeoff`,
      detail: 'Add lift rotors, or add wings plus forward thrust for a runway departure.',
    })
  }

  if (ctWeight > 0) {
    const dx = Math.abs(cg.x - ct.x)
    const dz = Math.abs(cg.z - ct.z)
    if (dx > 0.1 || dz > 0.16) {
      checks.push({
        id: 'cg',
        level: 'fail',
        label: 'CG is offset from center of thrust',
        detail: `Lateral ${dx.toFixed(2)} m, longitudinal ${dz.toFixed(2)} m. Hover will pitch or roll.`,
      })
    } else if (dx > 0.05 || dz > 0.08) {
      checks.push({
        id: 'cg',
        level: 'warn',
        label: 'CG / CT alignment is loose',
        detail: `Lateral ${dx.toFixed(2)} m, longitudinal ${dz.toFixed(2)} m. Expect a trim bias in hover.`,
      })
    } else {
      checks.push({
        id: 'cg',
        level: 'ok',
        label: 'CG sits under center of thrust',
        detail: `Offset ${dx.toFixed(2)} m lateral, ${dz.toFixed(2)} m longitudinal.`,
      })
    }
  }

  if (hoverPowerKw > 0 && continuousLiftPowerKw > 0 && hoverPowerKw > continuousLiftPowerKw) {
    checks.push({
      id: 'hover-power',
      level: hoverPowerKw > peakLiftPowerKw ? 'fail' : 'warn',
      label: 'Hover power exceeds continuous motor rating',
      detail: `${hoverPowerKw.toFixed(1)} kW hover vs ${continuousLiftPowerKw.toFixed(1)} kW continuous.`,
    })
  } else if (hoverPowerKw > 0) {
    checks.push({
      id: 'hover-power',
      level: 'ok',
      label: 'Hover power is inside the continuous budget',
      detail: `${hoverPowerKw.toFixed(1)} kW hover, ${continuousLiftPowerKw.toFixed(1)} kW continuous lift power.`,
    })
  }

  if (batteryEnergyKwh <= 0 && fuelEnergyKwh <= 0) {
    checks.push({
      id: 'energy',
      level: 'fail',
      label: 'No energy storage',
      detail: 'Place a battery pack, fuel tank, or range extender.',
    })
  } else if (hoverPowerKw > batteryPeakKw + generatorKw && hoverPowerKw > 0 && fuelEnergyKwh <= 0) {
    checks.push({
      id: 'energy',
      level: 'fail',
      label: 'Battery peak discharge is too low for hover',
      detail: `${(batteryPeakKw + generatorKw).toFixed(1)} kW available vs ${hoverPowerKw.toFixed(1)} kW hover.`,
    })
  } else if (hoverPowerKw > batteryContKw + generatorKw && hoverPowerKw > 0 && fuelEnergyKwh <= 0) {
    checks.push({
      id: 'energy',
      level: 'warn',
      label: 'Hover sits above continuous battery C-rate',
      detail: `${(batteryContKw + generatorKw).toFixed(1)} kW continuous vs ${hoverPowerKw.toFixed(1)} kW hover.`,
    })
  } else if (batteryEnergyKwh > 0 || fuelEnergyKwh > 0) {
    checks.push({
      id: 'energy',
      level: 'ok',
      label: fuelEnergyKwh > batteryEnergyKwh ? 'Fuel energy covers the flight bus' : 'Energy pack covers the hover bus',
      detail:
        fuelEnergyKwh > 0
          ? `${fuelEnergyKwh.toFixed(1)} kWh usable fuel, ${batteryEnergyKwh.toFixed(1)} kWh battery.`
          : `${batteryEnergyKwh.toFixed(1)} kWh installed, ${batteryContKw.toFixed(0)} kW continuous.`,
    })
  }

  if (hasWings && !parts.some((p) => getCatalogPart(p.catalogId).kind === 'tail')) {
    checks.push({
      id: 'tail',
      level: 'warn',
      label: 'Wings fitted without a tail',
      detail: 'Pitch and yaw damping will be weak in wing-borne flight.',
    })
  }
  if (hasWings && clWeight > 0) {
    const dz = Math.abs(cg.z - cl.z)
    if (dz > 0.35) {
      checks.push({
        id: 'cl',
        level: 'warn',
        label: 'Center of lift is far from CG',
        detail: `Longitudinal CL offset ${dz.toFixed(2)} m. Cruise trim drag will rise.`,
      })
    }
  }
  if (wheelCount < 3) {
    checks.push({
      id: 'wheels',
      level: 'warn',
      label: 'Road stance is incomplete',
      detail: `${wheelCount} hub wheel${wheelCount === 1 ? '' : 's'} fitted. Four wheels are needed for stable driving.`,
    })
  } else {
    checks.push({
      id: 'wheels',
      level: 'ok',
      label: `${wheelCount} hub wheels ready for the road`,
      detail: 'Ground drive uses hub-motor torque and rolling resistance.',
    })
  }

  return {
    bodyMassKg: bodyMass,
    partsMassKg: partsMass,
    totalMassKg,
    totalMassLb: totalMassKg * KG_TO_LB,
    cd,
    frontalAreaM2: frontal,
    maxVerticalThrustN,
    maxForwardThrustN,
    twr,
    cg,
    ct,
    cl,
    hasThrust: ctWeight > 0,
    hasLift: clWeight > 0,
    diskAreaM2,
    diskLoadingNm2,
    hoverPowerKw,
    continuousLiftPowerKw,
    peakLiftPowerKw,
    batteryEnergyKwh,
    usableEnergyKwh,
    generatorKw,
    hoverTimeMin,
    cruiseSpeedMs,
    cruisePowerKw,
    cruiseRangeMi,
    roadRangeMi,
    stallSpeedMs,
    stallSpeedMph: stallSpeedMs * MS_TO_MPH,
    wingAreaM2: wingArea,
    wingSpanM: wingSpan,
    batteryContKw,
    batteryPeakKw,
    wheelCount,
    checks,
  }
}

export function formatKg(n: number): string {
  return `${n.toFixed(1)} kg`
}

export function formatN(n: number): string {
  return `${n.toFixed(0)} N`
}
