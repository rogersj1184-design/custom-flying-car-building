import type { EngineeringReport } from '../types'

function Marker({
  position,
  color,
}: {
  position: [number, number, number]
  color: string
}) {
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.85} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.012, 8, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
    </group>
  )
}

export function EngineeringMarkers({ report }: { report: EngineeringReport }) {
  return (
    <group>
      <Marker position={[report.cg.x, report.cg.y, report.cg.z]} color="#ffb020" />
      {report.hasThrust ? (
        <Marker position={[report.ct.x, report.ct.y, report.ct.z]} color="#3ee0c5" />
      ) : null}
      {report.hasLift ? (
        <Marker position={[report.cl.x, report.cl.y, report.cl.z]} color="#7aa7ff" />
      ) : null}
    </group>
  )
}
