import type { EngineeringReport } from '../types'

function overlayMaterial(color: string, opacity = 1) {
  return (
    <meshBasicMaterial
      color={color}
      transparent={opacity < 1}
      opacity={opacity}
      depthTest={false}
      depthWrite={false}
    />
  )
}

function CogMarker({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} renderOrder={20}>
      <mesh renderOrder={20} raycast={() => undefined}>
        <sphereGeometry args={[0.09, 18, 18]} />
        {overlayMaterial('#ffcc33')}
      </mesh>
      <mesh renderOrder={21} raycast={() => undefined}>
        <sphereGeometry args={[0.045, 14, 14]} />
        {overlayMaterial('#111111')}
      </mesh>
      <mesh renderOrder={21} raycast={() => undefined}>
        <boxGeometry args={[0.28, 0.012, 0.012]} />
        {overlayMaterial('#111111')}
      </mesh>
      <mesh renderOrder={21} raycast={() => undefined}>
        <boxGeometry args={[0.012, 0.28, 0.012]} />
        {overlayMaterial('#111111')}
      </mesh>
      <mesh renderOrder={21} raycast={() => undefined}>
        <boxGeometry args={[0.012, 0.012, 0.28]} />
        {overlayMaterial('#111111')}
      </mesh>
    </group>
  )
}

function CotMarker({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} renderOrder={20}>
      <mesh renderOrder={20} rotation={[0, 0, Math.PI / 4]} raycast={() => undefined}>
        <octahedronGeometry args={[0.11, 0]} />
        {overlayMaterial('#3ee0c5')}
      </mesh>
      <mesh position={[0, 0.16, 0]} renderOrder={21} raycast={() => undefined}>
        <coneGeometry args={[0.045, 0.14, 10]} />
        {overlayMaterial('#9ff6e8')}
      </mesh>
      <mesh position={[0, 0.05, 0]} renderOrder={21} raycast={() => undefined}>
        <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
        {overlayMaterial('#3ee0c5')}
      </mesh>
    </group>
  )
}

function LiftMarker({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} renderOrder={18}>
      <mesh renderOrder={18} raycast={() => undefined}>
        <sphereGeometry args={[0.07, 14, 14]} />
        {overlayMaterial('#7aa7ff', 0.95)}
      </mesh>
    </group>
  )
}

export function EngineeringMarkers({
  report,
  showBalance = true,
  showLift = true,
}: {
  report: EngineeringReport
  showBalance?: boolean
  showLift?: boolean
}) {
  return (
    <group>
      {showBalance ? <CogMarker position={[report.cg.x, report.cg.y, report.cg.z]} /> : null}
      {showBalance && report.hasThrust ? (
        <CotMarker position={[report.ct.x, report.ct.y, report.ct.z]} />
      ) : null}
      {showLift && report.hasLift ? (
        <LiftMarker position={[report.cl.x, report.cl.y, report.cl.z]} />
      ) : null}
    </group>
  )
}
