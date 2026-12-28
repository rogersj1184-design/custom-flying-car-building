import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { bindKeyboard, readControls } from '../input/controls'
import { analyzeVehicle } from '../physics/engineering'
import { createFlightState, resetFlight, stepFlight, type FlightState } from '../physics/flightModel'
import { useVehicleStore } from '../store/vehicleStore'
import { Airfield } from './Airfield'
import { VehicleModel } from './VehicleModel'

export interface HudSnapshot {
  speedMph: number
  altitudeM: number
  soc: number
  powerKw: number
  onGround: boolean
  tiltDeg: number
  crashed: boolean
  twr: number
}

interface Props {
  onHud: (hud: HudSnapshot) => void
}

function ChaseFill() {
  const light = useRef<THREE.PointLight>(null)
  const { camera } = useThree()
  useFrame(() => {
    light.current?.position.copy(camera.position)
  })
  return <pointLight ref={light} intensity={28} distance={36} color="#ffffff" />
}

function FlightRig({ onHud }: Props) {
  const body = useVehicleStore((s) => s.body)
  const storedParts = useVehicleStore((s) => s.parts)
  const parts = useMemo(
    () => storedParts.map((part) => (part.folded ? { ...part, folded: false } : part)),
    [storedParts],
  )
  const flightMode = useVehicleStore((s) => s.flightMode)
  const report = useMemo(() => analyzeVehicle(body, parts), [body, parts])
  const state = useRef<FlightState>(createFlightState())
  const craft = useRef<THREE.Group>(null)
  const hudClock = useRef(0)
  const [visual, setVisual] = useState({ tiltDeg: 90, rotorSpin: 4, wheelSpin: 0, brake: 0, throttle: 0 })
  const { camera } = useThree()

  useEffect(() => bindKeyboard(), [])
  useEffect(() => {
    resetFlight(state.current)
  }, [body, parts])

  useFrame((_, dt) => {
    const clamped = Math.min(dt, 0.033)
    const input = readControls(flightMode)
    if (input.reset) resetFlight(state.current)
    stepFlight(state.current, body, parts, report, input, clamped)
    const sim = state.current
    if (craft.current) {
      craft.current.position.copy(sim.position)
      craft.current.quaternion.copy(sim.quaternion)
    }
    const back = new THREE.Vector3(0, 3.4, -12.5).applyQuaternion(sim.quaternion)
    const desired = sim.position.clone().add(back)
    camera.position.lerp(desired, 1 - Math.exp(-clamped * 3.2))
    camera.lookAt(sim.position.x, sim.position.y + 0.8, sim.position.z)

    hudClock.current += clamped
    if (hudClock.current > 0.08) {
      hudClock.current = 0
      onHud({
        speedMph: sim.airspeed * 2.236936,
        altitudeM: sim.altitude,
        soc: sim.soc,
        powerKw: sim.powerKw,
        onGround: sim.onGround,
        tiltDeg: sim.tiltDeg,
        crashed: sim.crashed,
        twr: report.twr,
      })
      setVisual({
        tiltDeg: sim.tiltDeg,
        rotorSpin: 3 + input.throttle * 30,
        wheelSpin: sim.onGround ? sim.airspeed * 2.4 : 0,
        brake: input.brake,
        throttle: input.throttle,
      })
    }
  })

  return (
    <group ref={craft}>
      <VehicleModel
        body={body}
        parts={parts}
        tiltDeg={visual.tiltDeg}
        rotorSpin={visual.rotorSpin}
        wheelSpin={visual.wheelSpin}
        brake={visual.brake}
        throttle={visual.throttle}
      />
    </group>
  )
}

export function TestCanvas({ onHud }: Props) {
  return (
    <Canvas shadows="percentage" camera={{ position: [0, 4.2, -174], fov: 50 }} dpr={[1, 1.6]}>
      <color attach="background" args={['#8eb7d8']} />
      <fog attach="fog" args={['#8eb7d8', 80, 260]} />
      <hemisphereLight args={['#f2f8ff', '#4a6740', 1.35]} />
      <ambientLight intensity={0.62} />
      <directionalLight castShadow position={[40, 60, 20]} intensity={1.7} />
      <directionalLight position={[-8, 6, -18]} intensity={1.15} color="#f4f7fb" />
      <ChaseFill />
      <Airfield />
      <FlightRig onHud={onHud} />
    </Canvas>
  )
}
