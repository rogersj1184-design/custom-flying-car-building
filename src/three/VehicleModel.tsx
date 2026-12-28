import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildVehicleGroup, setLampBoost, setTiltOnVehicle, spinVehicle } from './geometry'
import type { BodyConfig, PlacedPart, ShellMode } from '../types'

interface Props {
  body: BodyConfig
  parts: PlacedPart[]
  selectedId?: string | null
  tiltDeg?: number
  rotorSpin?: number
  wheelSpin?: number
  placing?: boolean
  brake?: number
  throttle?: number
  shellMode?: ShellMode
  onSelectPart?: (id: string) => void
  onBodyClick?: (point: THREE.Vector3, normal: THREE.Vector3) => void
}

export function VehicleModel({
  body,
  parts,
  selectedId,
  tiltDeg = 90,
  rotorSpin = 0,
  wheelSpin = 0,
  placing = false,
  brake = 0,
  throttle = 0,
  shellMode = 'solid',
  onSelectPart,
  onBodyClick,
}: Props) {
  const group = useMemo(
    () => buildVehicleGroup(body, parts, { glass: true, shellMode }),
    [body, parts, shellMode],
  )
  const spinRef = useRef({ rotor: 0, wheel: 0 })

  useEffect(() => {
    return () => {
      group.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material
        if (Array.isArray(material)) material.forEach((item) => item.dispose())
        else if (material) material.dispose()
      })
    }
  }, [group])

  useEffect(() => {
    group.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      const material = mesh.material as THREE.MeshStandardMaterial
      if (!material || !('emissive' in material)) return
      if (mesh.userData.lamp) return
      const selected = mesh.userData.instanceId && mesh.userData.instanceId === selectedId
      material.emissive = new THREE.Color(selected ? '#3ee0c5' : '#000000')
      material.emissiveIntensity = selected ? 0.35 : 0
    })
  }, [group, selectedId])

  useFrame((_, dt) => {
    setTiltOnVehicle(group, tiltDeg)
    setLampBoost(group, brake, throttle)
    if (rotorSpin !== 0 || wheelSpin !== 0) {
      spinRef.current.rotor = rotorSpin
      spinRef.current.wheel = wheelSpin
      spinVehicle(group, rotorSpin * dt, wheelSpin * dt)
    }
  })

  return (
    <primitive
      object={group}
      onPointerDown={(event: { stopPropagation: () => void; point: THREE.Vector3; face?: THREE.Face | null; object: THREE.Object3D }) => {
        event.stopPropagation()
        const id = event.object.userData.instanceId as string | undefined
        if (id && onSelectPart && !placing) {
          onSelectPart(id)
          return
        }
        if (onBodyClick && event.face) {
          const normal = event.face.normal.clone().transformDirection(event.object.matrixWorld)
          onBodyClick(event.point.clone(), normal)
        }
      }}
    />
  )
}
