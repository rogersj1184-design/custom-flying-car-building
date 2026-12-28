import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { analyzeVehicle } from '../physics/engineering'
import { useVehicleStore } from '../store/vehicleStore'
import { garageView } from './garageDrop'
import { EngineeringMarkers } from './Markers'
import { VehicleModel } from './VehicleModel'

function GarageBridge() {
  const { camera, scene, gl } = useThree()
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
  return null
}

export function GarageCanvas() {
  const body = useVehicleStore((s) => s.body)
  const parts = useVehicleStore((s) => s.parts)
  const selectedPartId = useVehicleStore((s) => s.selectedPartId)
  const catalogId = useVehicleStore((s) => s.catalogId)
  const showMarkers = useVehicleStore((s) => s.showMarkers)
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
        onSelectPart={selectPart}
        onBodyClick={(point, normal) => {
          if (!catalogId) return
          const snapped = point.clone().add(normal.multiplyScalar(0.1))
          placePart(catalogId, [snapped.x, Math.max(0.12, snapped.y), snapped.z])
        }}
      />
      {showMarkers ? <EngineeringMarkers report={report} /> : null}
      <ContactShadows opacity={0.45} scale={12} blur={2.4} far={6} />
      <OrbitControls makeDefault minDistance={3.2} maxDistance={14} maxPolarAngle={Math.PI / 2.05} />
    </Canvas>
  )
}
