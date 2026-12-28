import * as THREE from 'three'
import { getCatalogPart } from '../data/catalog'
import type { BodyConfig, EngineeringReport, FlightMode, PlacedPart } from '../types'
import { G, RHO, analyzeVehicle, clamp } from './engineering'

export interface ControlInput {
  throttle: number
  steer: number
  pitch: number
  roll: number
  yaw: number
  brake: number
  flightMode: FlightMode
}

export interface FlightState {
  position: THREE.Vector3
  velocity: THREE.Vector3
  quaternion: THREE.Quaternion
  angularVelocity: THREE.Vector3
  soc: number
  onGround: boolean
  altitude: number
  airspeed: number
  powerKw: number
  tiltDeg: number
  crashed: boolean
}

export function createFlightState(): FlightState {
  return {
    position: new THREE.Vector3(0, 0, -160),
    velocity: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    angularVelocity: new THREE.Vector3(),
    soc: 1,
    onGround: true,
    altitude: 0,
    airspeed: 0,
    powerKw: 0,
    tiltDeg: 90,
    crashed: false,
  }
}

function localToWorld(q: THREE.Quaternion, v: THREE.Vector3): THREE.Vector3 {
  return v.clone().applyQuaternion(q)
}

export function stepFlight(
  state: FlightState,
  body: BodyConfig,
  parts: PlacedPart[],
  report: EngineeringReport,
  input: ControlInput,
  dt: number,
): void {
  const mass = Math.max(report.totalMassKg, 40)
  const weight = mass * G
  const targetTilt = input.flightMode === 'hover' ? 90 : 0
  state.tiltDeg += (targetTilt - state.tiltDeg) * Math.min(1, dt * 2.4)

  const force = new THREE.Vector3(0, -weight, 0)
  const torque = new THREE.Vector3()
  const cgLocal = new THREE.Vector3(report.cg.x, report.cg.y, report.cg.z)
  const cgWorld = localToWorld(state.quaternion, cgLocal).add(state.position)

  const energyLeft = state.soc > 0.005
  const throttle = energyLeft ? clamp(input.throttle, 0, 1) : 0
  let liftThrust = 0
  let wingLiftN = 0
  let electricalKw = 0

  const tiltRad = THREE.MathUtils.degToRad(state.tiltDeg)
  const hoverMix = Math.sin(tiltRad)
  const cruiseMix = Math.cos(tiltRad)

  for (const part of parts) {
    const catalog = getCatalogPart(part.catalogId)
    const partLocal = new THREE.Vector3(...part.position)
    const partWorld = localToWorld(state.quaternion, partLocal).add(state.position)
    const r = partWorld.clone().sub(cgWorld)

    if (
      catalog.kind === 'rotor' ||
      catalog.kind === 'tiltrotor' ||
      catalog.kind === 'edf' ||
      catalog.kind === 'turbine'
    ) {
      const verticalShare = catalog.kind === 'rotor' ? 1 : hoverMix
      const forwardShare = catalog.kind === 'rotor' ? 0 : cruiseMix
      const differential =
        1 +
        input.pitch * clamp((report.cg.z - part.position[2]) * 0.35, -0.35, 0.35) +
        input.roll * clamp((part.position[0] - report.cg.x) * 0.28, -0.35, 0.35)
      const thrust = catalog.maxThrustN * throttle * clamp(differential, 0.45, 1.45)
      const localDir = new THREE.Vector3(0, verticalShare, forwardShare).normalize()
      if (localDir.lengthSq() < 1e-6) localDir.set(0, 1, 0)
      const worldDir = localToWorld(state.quaternion, localDir)
      const f = worldDir.multiplyScalar(thrust)
      force.add(f)
      torque.add(r.clone().cross(f))
      liftThrust += thrust * verticalShare
      electricalKw += catalog.peakPowerKw * throttle ** 1.5
    } else if (catalog.kind === 'cruise' || catalog.kind === 'piston') {
      const thrust = catalog.maxThrustN * throttle
      const worldDir = localToWorld(state.quaternion, new THREE.Vector3(0, 0, 1))
      const f = worldDir.multiplyScalar(thrust)
      force.add(f)
      torque.add(r.clone().cross(f))
      electricalKw += catalog.peakPowerKw * throttle ** 1.4
    }
  }

  const vel = state.velocity
  const speed = vel.length()
  state.airspeed = speed
  const forward = localToWorld(state.quaternion, new THREE.Vector3(0, 0, 1))
  const up = localToWorld(state.quaternion, new THREE.Vector3(0, 1, 0))
  const right = localToWorld(state.quaternion, new THREE.Vector3(1, 0, 0))

  if (speed > 0.4) {
    const q = 0.5 * RHO * speed * speed
    const dragDir = vel.clone().normalize().multiplyScalar(-1)
    const parasite = q * report.cd * report.frontalAreaM2
    force.add(dragDir.clone().multiplyScalar(parasite))

    if (report.wingAreaM2 > 0.4) {
      const aoa = Math.asin(clamp(vel.clone().normalize().dot(up.clone().negate()), -0.6, 0.6))
      const rotateBoost =
        speed > report.stallSpeedMs * 0.82 && state.altitude < 8
          ? 0.62 + Math.max(0, input.pitch) * 0.25
          : 0
      const cl = clamp(
        0.42 + aoa * 4.6 + rotateBoost + (state.onGround ? input.pitch * 0.2 : input.pitch * 0.4),
        -0.4,
        1.45,
      )
      const liftMag = q * report.wingAreaM2 * cl
      wingLiftN = Math.max(0, liftMag)
      const liftDir = right.clone().cross(vel).normalize()
      if (liftDir.y < 0) liftDir.multiplyScalar(-1)
      const lift = liftDir.multiplyScalar(Math.max(0, liftMag))
      force.add(lift)
      const clWorld = localToWorld(state.quaternion, new THREE.Vector3(report.cl.x, report.cl.y, report.cl.z)).add(
        state.position,
      )
      torque.add(clWorld.sub(cgWorld).cross(lift))
      const induced = (liftMag * liftMag) / (Math.max(q, 1) * Math.PI * Math.max(report.wingSpanM, 2) ** 2 * 0.8)
      force.add(dragDir.clone().multiplyScalar(induced))
    }
  }

  const wheelCount = report.wheelCount
  if (state.onGround) {
    const drivePower = parts
      .filter((part) => getCatalogPart(part.catalogId).kind === 'wheel')
      .reduce((sum, part) => sum + getCatalogPart(part.catalogId).peakPowerKw, 0)
    const driveForceMax = wheelCount >= 2 && energyLeft ? (drivePower * 1000) / Math.max(speed, 4) : 0
    const drive = clamp(throttle * driveForceMax, 0, mass * 6)
    const heading = new THREE.Vector3(forward.x, 0, forward.z).normalize()
    force.add(heading.multiplyScalar(drive * (1 - input.brake)))
    electricalKw += drivePower * throttle * 0.55
    const rolling = vel.clone().setY(0)
    if (rolling.length() > 0.05) {
      force.add(rolling.normalize().multiplyScalar(-0.012 * weight - input.brake * mass * 7))
    }
    state.angularVelocity.y += input.steer * 1.8 * dt * clamp(speed / 6, 0.15, 1.4)
    if (report.wingAreaM2 > 0.4 && speed > report.stallSpeedMs * 0.82 && throttle > 0.55) {
      const rotate = Math.max(input.pitch, 0.45)
      state.angularVelocity.x += rotate * 1.6 * dt
    }
    vel.y = Math.min(vel.y, 0)
  } else {
    torque.x += input.pitch * mass * 1.8
    torque.z += -input.roll * mass * 1.8
    torque.y += input.yaw * mass * 1.2
  }

  const cgCt = new THREE.Vector3(report.ct.x - report.cg.x, 0, report.ct.z - report.cg.z)
  if (!state.onGround && report.hasThrust) {
    torque.x += cgCt.z * liftThrust * 0.55
    torque.z += -cgCt.x * liftThrust * 0.55
  }

  const euler = new THREE.Euler().setFromQuaternion(state.quaternion, 'YXZ')
  if (!state.onGround) {
    torque.x += -euler.x * mass * 6.5 - state.angularVelocity.x * mass * 2.4
    torque.z += -euler.z * mass * 6.5 - state.angularVelocity.z * mass * 2.4
    torque.y += -state.angularVelocity.y * mass * 1.6
  }

  const inertia = mass * 1.15
  state.angularVelocity.x += (torque.x / inertia) * dt
  state.angularVelocity.y += (torque.y / inertia) * dt
  state.angularVelocity.z += (torque.z / inertia) * dt
  state.angularVelocity.multiplyScalar(state.onGround ? 0.86 : 0.992)

  const dq = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      state.angularVelocity.x * dt,
      state.angularVelocity.y * dt,
      state.angularVelocity.z * dt,
      'YXZ',
    ),
  )
  state.quaternion.multiply(dq).normalize()
  if (state.onGround) {
    const groundEuler = new THREE.Euler().setFromQuaternion(state.quaternion, 'YXZ')
    groundEuler.x = clamp(groundEuler.x, -0.08, 0.22)
    groundEuler.z = clamp(groundEuler.z, -0.08, 0.08)
    state.quaternion.setFromEuler(groundEuler)
    state.angularVelocity.x *= 0.4
    state.angularVelocity.z *= 0.4
  }

  const accel = force.multiplyScalar(1 / mass)
  state.velocity.addScaledVector(accel, dt)
  state.position.addScaledVector(state.velocity, dt)

  const ride = 0.02
  if (state.position.y <= ride) {
    state.position.y = ride
    if (state.velocity.y < -7) state.crashed = true
    state.velocity.y = Math.max(0, state.velocity.y)
    state.onGround = true
    if (wheelCount < 2) {
      state.velocity.x *= 0.9
      state.velocity.z *= 0.9
    }
  } else {
    const wingReady = report.wingAreaM2 > 0.4 && speed > report.stallSpeedMs * 1.05 && wingLiftN > weight * 1.02
    const groundEffect = state.altitude < 3.2
    const geLift = liftThrust * (groundEffect ? 1.08 : 1)
    const vtolReady = report.twr >= 1.0 && geLift > weight * 0.98
    const marginalHop =
      report.twr >= 0.95 && report.twr < 1.05 && geLift > weight * 0.88 && state.altitude < 3.05
    const canLeave = vtolReady || marginalHop || wingReady
    if (state.position.y <= ride + 0.05 && !canLeave) {
      state.onGround = true
      state.position.y = ride
      state.velocity.y = Math.max(0, state.velocity.y)
    } else {
      state.onGround = false
    }
  }

  if (!state.onGround && report.wingAreaM2 <= 0.4 && report.twr < 1.05 && state.altitude > 3) {
    state.velocity.y -= 5.5 * dt
    electricalKw *= 1.18
  }

  state.altitude = Math.max(0, state.position.y)
  const gen = report.generatorKw
  const netKw = Math.max(0, electricalKw - gen)
  const capacity = Math.max(report.usableEnergyKwh, 0.001)
  state.powerKw = electricalKw
  state.soc = clamp(state.soc - (netKw * dt) / 3600 / capacity, 0, 1)

  const bound = 420
  state.position.x = clamp(state.position.x, -bound, bound)
  state.position.z = clamp(state.position.z, -bound, bound)
  if (state.position.y > 180) state.position.y = 180

  void body
}

export function resetFlight(state: FlightState): void {
  const fresh = createFlightState()
  state.position.copy(fresh.position)
  state.velocity.set(0, 0, 0)
  state.quaternion.identity()
  state.angularVelocity.set(0, 0, 0)
  state.soc = 1
  state.onGround = true
  state.altitude = 0
  state.airspeed = 0
  state.powerKw = 0
  state.tiltDeg = 90
  state.crashed = false
}

export function liveReport(body: BodyConfig, parts: PlacedPart[]): EngineeringReport {
  return analyzeVehicle(body, parts)
}
