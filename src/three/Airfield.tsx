export function Airfield() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial color="#3d6a3a" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 40]} receiveShadow>
        <planeGeometry args={[28, 420]} />
        <meshStandardMaterial color="#2a2f36" roughness={0.8} />
      </mesh>
      {Array.from({ length: 28 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -140 + i * 14]}>
          <planeGeometry args={[1.1, 6]} />
          <meshStandardMaterial color="#e8eef3" />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[22, 0.025, 10]} receiveShadow>
        <planeGeometry args={[10, 220]} />
        <meshStandardMaterial color="#3a414a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24, 0.025, 0]}>
        <ringGeometry args={[18, 26, 40]} />
        <meshStandardMaterial color="#3a414a" />
      </mesh>
      {[
        [-48, 4, 30],
        [56, 6, -20],
        [-70, 5, -80],
        [80, 7, 90],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]} castShadow>
          <coneGeometry args={[10 + i, 8 + i * 1.4, 7]} />
          <meshStandardMaterial color={i % 2 ? '#4d6b45' : '#3f5c3c'} />
        </mesh>
      ))}
      {[
        [12, 0, -40],
        [-12, 0, -10],
        [12, 0, 20],
        [-12, 0, 50],
        [12, 0, 80],
      ].map((pos, i) => (
        <mesh key={`pylon-${i}`} position={[pos[0], 1.2, pos[2]]} castShadow>
          <cylinderGeometry args={[0.18, 0.22, 2.4, 8]} />
          <meshStandardMaterial color={i % 2 ? '#ffb020' : '#3ee0c5'} />
        </mesh>
      ))}
      {[10, 25, 50, 100].map((alt) => (
        <mesh key={alt} position={[0, alt, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[16 + alt * 0.08, 0.08, 8, 64]} />
          <meshStandardMaterial color="#9ad7ff" transparent opacity={0.45} />
        </mesh>
      ))}
    </group>
  )
}
