import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { getCatalogPart } from '../data/catalog'
import { evaluatePlacement, snapPlacementPoint } from '../physics/collision'
import { analyzeVehicle } from '../physics/engineering'
import { useVehicleStore } from '../store/vehicleStore'
import { garageView } from './garageDrop'
import { createPartObject } from './geometry'
import { EngineeringMarkers } from './Markers'
import { VehicleModel } from './VehicleModel'

function GarageBridge() {
  const { camera, scene, gl } = useThree()
  const catalogId = useVehicleStore((s) => s.catalogId)
  const body = useVehicleStore((s) => s.body)
  const parts = useVehicleStore((s) => s.parts)
  const mirror = useVehicleStore((s) => s.mirror)
  const setPreview = useVehicleStore((s) => s.setPreview)

  useEffect(() => {
    garageView.camera = camera
    garageView.scene = scene
    garageView.canvas = gl.domElement
    return () => {
      garageView.camera = null
      garageView.scene = null
      garageView.canvas = null
    }
  }, [camera, scene, gl])

  useEffect(() => {
    const canvas = gl.domElement
    const onMove = (event: PointerEvent) => {
      if (!catalogId) {
        setPreview(null)
        return
      }
      const rect = canvas.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )
      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObjects(scene.children, true)
      const hit = hits.find((item) => item.object.userData.isBody || item.object.userData.instanceId)
      if (!hit || !hit.face) {
        setPreview(null)
        return
      }
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
      const snapped = snapPlacementPoint(
        catalogId,
        [hit.point.x, hit.point.y, hit.point.z],
        [normal.x, normal.y, normal.z],
      )
      const candidates = [
        {
          instanceId: 'preview-a',
          catalogId,
          position: snapped,
          rotation: [0, 0, 0] as [number, number, number],
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
        },
      ]
      const kind = getCatalogPart(catalogId).kind
      const centerline =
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
      if (mirror && Math.abs(snapped[0]) > 0.08 && !centerline) {
        candidates.push({
          ...candidates[0],
          instanceId: 'preview-b',
          position: [-snapped[0], snapped[1], snapped[2]],
        })
      }
      const result = evaluatePlacement(body, parts, candidates)
      setPreview({
        catalogId,
        position: snapped,
        blocked: result.blocked,
        reason: result.reason,
      })
    }
    const onLeave = () => setPreview(null)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    return () => {
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
    }
  }, [camera, scene, gl, catalogId, body, parts, mirror, setPreview])

  return null
}

function PlacementGhost() {
  const preview = useVehicleStore((s) => s.preview)
  const group = useMemo(() => {
    if (!preview) return null
    const visual = createPartObject({
      instanceId: 'preview',
      catalogId: preview.catalogId,
      position: preview.position,
      rotation: [0, 0, 0],
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
    })
    visual.traverse((child) => {
      const mesh = child as THREE.Mesh
      if (!mesh.isMesh) return
      const material = (mesh.material as THREE.MeshStandardMaterial).clone()
      material.transparent = true
      material.opacity = 0.55
      material.depthWrite = false
      if (preview.blocked) {
        material.color = new THREE.Color('#ff4d5a')
        material.emissive = new THREE.Color('#ff4d5a')
        material.emissiveIntensity = 0.55
      }
      mesh.material = material
    })
    return visual
  }, [preview])

  useEffect(() => {
    return () => {
      group?.traverse((child) => {
        const mesh = child as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const material = mesh.material
        if (Array.isArray(material)) material.forEach((item) => item.dispose())
        else if (material) material.dispose()
      })
    }
  }, [group])

  if (!group) return null
  return <primitive object={group} />
}

export function GarageCanvas() {
  const body = useVehicleStore((s) => s.body)
  const parts = useVehicleStore((s) => s.parts)
  const selectedPartId = useVehicleStore((s) => s.selectedPartId)
  const catalogId = useVehicleStore((s) => s.catalogId)
  const showMarkers = useVehicleStore((s) => s.showMarkers)
  const showBalance = useVehicleStore((s) => s.showBalance)
  const shellMode = useVehicleStore((s) => s.shellMode)
  const selectPart = useVehicleStore((s) => s.selectPart)
  const placePart = useVehicleStore((s) => s.placePart)
  const report = useMemo(() => analyzeVehicle(body, parts), [body, parts])

  return (
    <Canvas
      shadows="percentage"
      camera={{ position: [5.4, 2.8, 6.2], fov: 42 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true }}
      onPointerMissed={() => selectPart(null)}
    >
      <color attach="background" args={['#0b121b']} />
      <fog attach="fog" args={['#0b121b', 16, 34]} />
      <GarageBridge />
      <hemisphereLight args={['#e7f4ff', '#243044', 1.15]} />
      <directionalLight
        castShadow
        position={[6, 9, 4]}
        intensity={2.05}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.7} color="#9ad7ff" />
      <ambientLight intensity={0.28} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#121a24" metalness={0.2} roughness={0.7} />
      </mesh>
      <gridHelper args={[18, 36, '#2a3b4d', '#1a2733']} position={[0, 0.01, 0]} />
      <VehicleModel
        body={body}
        parts={parts}
        selectedId={selectedPartId}
        tiltDeg={90}
        rotorSpin={catalogId ? 0 : 1.2}
        placing={!!catalogId}
        shellMode={shellMode}
        onSelectPart={selectPart}
        onBodyClick={(point, normal) => {
          if (!catalogId) return
          const snapped = snapPlacementPoint(
            catalogId,
            [point.x, point.y, point.z],
            [normal.x, normal.y, normal.z],
          )
          placePart(catalogId, snapped)
        }}
      />
      <PlacementGhost />
      {showBalance || showMarkers ? (
        <EngineeringMarkers report={report} showBalance={showBalance} showLift={showMarkers} />
      ) : null}
      <ContactShadows opacity={0.45} scale={12} blur={2.4} far={6} />
      <OrbitControls makeDefault minDistance={3.2} maxDistance={14} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  )
}
