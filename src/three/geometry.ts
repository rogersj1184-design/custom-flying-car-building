import * as THREE from 'three'
import { getCatalogPart } from '../data/catalog'
import { isBodyKind, partScaleXYZ } from '../data/scale'
import type { BodyConfig, BodyMaterial, CatalogPart, PlacedPart, ShellMode } from '../types'
import { buildBodyPart } from './bodyParts'
import { buildInteriorOrFuelPart } from './interiorParts'

const MATERIAL_LOOK: Record<BodyMaterial, { color: string; metalness: number; roughness: number }> = {
  carbon: { color: '#5b6d82', metalness: 0.38, roughness: 0.36 },
  aluminum: { color: '#c3ccd4', metalness: 0.86, roughness: 0.26 },
  steel: { color: '#8b929a', metalness: 0.72, roughness: 0.38 },
}

export function bodyMaterial(material: BodyMaterial): THREE.MeshStandardMaterial {
  const look = MATERIAL_LOOK[material]
  return new THREE.MeshStandardMaterial({
    color: look.color,
    metalness: look.metalness,
    roughness: look.roughness,
  })
}

export function bodyProfile(body: BodyConfig, t: number): { halfW: number; y0: number; y1: number; z: number } {
  const z = (t - 0.5) * body.length
  const nose = THREE.MathUtils.smoothstep(t, 0.78, 1)
  const tail = THREE.MathUtils.smoothstep(1 - t, 0.78, 1)
  let halfW = body.width * 0.5
  let y0 = 0.38
  let y1 = 0.38 + body.height * 0.62
  const cabin = body.cabinHeight

  if (body.style === 'coupe') {
    halfW *= 0.78 + 0.22 * Math.sin(Math.PI * t)
    y1 = 0.38 + body.height * (0.5 + 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.15)))
    if (t > 0.38 && t < 0.78) y1 += cabin * body.height * 0.55
    y1 -= nose * body.noseRake * body.height * 0.28
    y0 += nose * 0.04
    halfW *= 1 - nose * 0.28 - tail * 0.12
  } else if (body.style === 'hatch') {
    halfW *= 0.84 + 0.16 * Math.sin(Math.PI * t)
    y1 = 0.4 + body.height * 0.52
    if (t > 0.28 && t < 0.82) y1 += cabin * body.height * 0.62
    y1 -= nose * body.noseRake * body.height * 0.22
    halfW *= 1 - nose * 0.22 - tail * 0.08
  } else if (body.style === 'teardrop') {
    const belly = Math.sin(Math.PI * t)
    halfW *= 0.42 + 0.58 * belly
    y1 = 0.4 + body.height * (0.38 + 0.5 * belly) + cabin * body.height * 0.25 * belly
    y0 = 0.36 + (1 - belly) * 0.08
    y1 -= nose * body.noseRake * 0.12
  } else {
    halfW *= 0.8 + 0.2 * Math.sin(Math.PI * t)
    y0 = 0.46
    y1 = 0.46 + body.height * 0.48
    if (t > 0.34 && t < 0.7) y1 += cabin * body.height * 0.4
    y1 -= nose * body.noseRake * 0.1
    halfW *= 1 - nose * 0.18
  }

  return { halfW: Math.max(0.12, halfW), y0, y1: Math.max(y0 + 0.16, y1), z }
}

export function createBodyGeometry(body: BodyConfig): THREE.BufferGeometry {
  const stations = 28
  const radial = 20
  const positions: number[] = []
  const indices: number[] = []

  for (let i = 0; i <= stations; i += 1) {
    const t = i / stations
    const { halfW, y0, y1, z } = bodyProfile(body, t)
    const cy = (y0 + y1) * 0.5
    const hh = (y1 - y0) * 0.5
    for (let j = 0; j < radial; j += 1) {
      const a = (j / radial) * Math.PI * 2
      const cx = Math.cos(a)
      const sy = Math.sin(a)
      const nx = Math.sign(cx) * Math.abs(cx) ** 0.72
      const ny = Math.sign(sy) * Math.abs(sy) ** 0.78
      positions.push(nx * halfW, cy + ny * hh, z)
    }
  }

  for (let i = 0; i < stations; i += 1) {
    for (let j = 0; j < radial; j += 1) {
      const a = i * radial + j
      const b = i * radial + ((j + 1) % radial)
      const c = (i + 1) * radial + j
      const d = (i + 1) * radial + ((j + 1) % radial)
      indices.push(a, c, b, b, c, d)
    }
  }

  const noseCenter = positions.length / 3
  const nose = bodyProfile(body, 1)
  positions.push(0, (nose.y0 + nose.y1) * 0.5, nose.z)
  const tailCenter = positions.length / 3
  const tail = bodyProfile(body, 0)
  positions.push(0, (tail.y0 + tail.y1) * 0.5, tail.z)

  for (let j = 0; j < radial; j += 1) {
    const a = stations * radial + j
    const b = stations * radial + ((j + 1) % radial)
    indices.push(noseCenter, a, b)
    const c = j
    const d = (j + 1) % radial
    indices.push(tailCenter, d, c)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function createGlassGeometry(body: BodyConfig): THREE.BufferGeometry {
  const glassBody: BodyConfig = {
    ...body,
    width: body.width * 0.72,
    height: body.height * 0.42,
    cabinHeight: Math.min(0.85, body.cabinHeight + 0.12),
  }
  const geometry = createBodyGeometry(glassBody)
  geometry.translate(0, body.height * 0.28, body.style === 'hatch' ? -0.08 : 0.04)
  return geometry
}

function addMesh(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position?: [number, number, number],
  rotation?: [number, number, number],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (position) mesh.position.set(...position)
  if (rotation) mesh.rotation.set(...rotation)
  group.add(mesh)
  return mesh
}

function metal(color: string, metalness = 0.7, roughness = 0.32): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

function makeBlades(count: number, radius: number, chord: number, color: string): THREE.Group {
  const spin = new THREE.Group()
  spin.name = 'spin'
  const mat = metal(color, 0.45, 0.4)
  for (let i = 0; i < count; i += 1) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(chord, 0.018, radius * 0.92), mat)
    blade.position.z = radius * 0.42
    const holder = new THREE.Group()
    holder.rotation.y = (i / count) * Math.PI * 2
    holder.add(blade)
    spin.add(holder)
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.12, radius * 0.12, 0.06, 16), mat)
  spin.add(hub)
  return spin
}

function buildRotor(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const r = catalog.diskDiameterM / 2
  addMesh(group, new THREE.CylinderGeometry(0.11, 0.13, 0.16, 16), metal('#2b333d'), [0, -0.08, 0])
  const blades = makeBlades(2, r, 0.07, '#d9e2ea')
  blades.rotation.x = Math.PI / 2
  group.add(blades)
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(r, 28),
    new THREE.MeshStandardMaterial({
      color: '#9ad7ff',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    }),
  )
  disc.rotation.x = -Math.PI / 2
  disc.name = 'disc'
  group.add(disc)
  return group
}

function buildTiltrotor(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const r = catalog.diskDiameterM / 2
  addMesh(group, new THREE.CylinderGeometry(0.16, 0.18, 0.42, 16), metal('#6d7f90'), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ])
  const tilt = new THREE.Group()
  tilt.name = 'tilt'
  addMesh(tilt, new THREE.CylinderGeometry(0.12, 0.12, 0.14, 16), metal('#3ee0c5', 0.4, 0.35), [0, 0.1, 0])
  const blades = makeBlades(5, r, 0.08, '#e8eef3')
  blades.rotation.x = Math.PI / 2
  blades.position.y = 0.16
  tilt.add(blades)
  group.add(tilt)
  return group
}

function buildEdf(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const tilt = new THREE.Group()
  tilt.name = 'tilt'
  const fanR = catalog.diskDiameterM * 0.72
  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * fanR * 2.15
    const duct = new THREE.Mesh(
      new THREE.CylinderGeometry(fanR, fanR, 0.18, 18, 1, true),
      metal('#4a5d70', 0.55, 0.32),
    )
    duct.position.set(x, 0, 0)
    tilt.add(duct)
    const blades = makeBlades(6, fanR * 0.82, 0.035, '#e4edf4')
    blades.rotation.x = Math.PI / 2
    blades.position.set(x, 0, 0)
    tilt.add(blades)
  }
  group.add(tilt)
  return group
}

function buildCruise(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const r = catalog.diskDiameterM / 2
  addMesh(group, new THREE.CylinderGeometry(0.16, 0.18, 0.36, 16), metal('#2a333c'), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ])
  const blades = makeBlades(catalog.id === 'magnix-magni350' ? 4 : 3, r, 0.09, '#d5dee6')
  blades.position.z = -0.22
  group.add(blades)
  return group
}

function buildGenerator(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.CylinderGeometry(0.16, 0.18, 0.55, 16), metal('#4a5560'), [0, 0, 0], [
    Math.PI / 2,
    0,
    0,
  ])
  addMesh(group, new THREE.CylinderGeometry(0.08, 0.1, 0.12, 12), metal('#ffb020', 0.3, 0.4), [0, 0, 0.32], [
    Math.PI / 2,
    0,
    0,
  ])
  return group
}

function buildBattery(catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const color = catalog.id === 'solid-state' ? '#3ee0c5' : catalog.id === 'amprius-sion' ? '#5aa7ff' : '#f0b429'
  addMesh(group, new THREE.BoxGeometry(0.42, 0.16, 0.62), metal(color, 0.35, 0.45))
  addMesh(group, new THREE.BoxGeometry(0.44, 0.03, 0.64), metal('#11161d', 0.4, 0.5), [0, 0.09, 0])
  return group
}

function buildWheel(): THREE.Group {
  const group = new THREE.Group()
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.08, 10, 20), metal('#3a414a', 0.15, 0.62))
  tire.rotation.y = Math.PI / 2
  tire.name = 'wheel'
  tire.castShadow = true
  group.add(tire)
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), metal('#c5ced6', 0.8, 0.25))
  rim.rotation.z = Math.PI / 2
  rim.name = 'wheel'
  group.add(rim)
  return group
}

function buildWing(part: PlacedPart, catalog: CatalogPart): THREE.Group {
  const group = new THREE.Group()
  const span = part.spanM ?? catalog.defaultSpanM
  const chord = part.chordM ?? catalog.defaultChordM
  const mat = metal('#d5dee8', 0.45, 0.38)
  const half = span / 2
  const left = new THREE.Mesh(new THREE.BoxGeometry(half, 0.05, chord), mat)
  left.position.set(half / 2 + 0.2, 0, 0)
  left.castShadow = true
  left.name = 'wing-left'
  const right = left.clone()
  right.position.x *= -1
  right.name = 'wing-right'
  group.add(left, right)
  if (catalog.foldable && part.folded) {
    left.scale.set(0.28, 1, 0.72)
    right.scale.set(0.28, 1, 0.72)
    left.position.set(1.18, 0.08, 0.02)
    right.position.set(-1.18, 0.08, 0.02)
  }
  return group
}

function buildTail(): THREE.Group {
  const group = new THREE.Group()
  const mat = metal('#d5dee8', 0.45, 0.38)
  addMesh(group, new THREE.BoxGeometry(1.5, 0.04, 0.38), mat)
  addMesh(group, new THREE.BoxGeometry(0.04, 0.42, 0.32), mat, [0, 0.2, -0.02])
  return group
}

function buildParachute(): THREE.Group {
  const group = new THREE.Group()
  addMesh(group, new THREE.CylinderGeometry(0.12, 0.14, 0.28, 14), metal('#c4493a', 0.3, 0.45))
  addMesh(group, new THREE.SphereGeometry(0.12, 12, 10), metal('#f0d7d2', 0.1, 0.6), [0, 0.16, 0])
  return group
}

export function createPartObject(part: PlacedPart): THREE.Group {
  const catalog = getCatalogPart(part.catalogId)
  let visual: THREE.Group
  if (catalog.kind === 'rotor') visual = buildRotor(catalog)
  else if (catalog.kind === 'tiltrotor') visual = buildTiltrotor(catalog)
  else if (catalog.kind === 'edf') visual = buildEdf(catalog)
  else if (catalog.kind === 'cruise') visual = buildCruise(catalog)
  else if (catalog.kind === 'generator') visual = buildGenerator()
  else if (catalog.kind === 'battery') visual = buildBattery(catalog)
  else if (catalog.kind === 'wheel') visual = buildWheel()
  else if (catalog.kind === 'wing') visual = buildWing(part, catalog)
  else if (catalog.kind === 'tail') visual = buildTail()
  else if (isBodyKind(catalog.kind)) visual = buildBodyPart(catalog)
  else if (
    catalog.kind === 'seat' ||
    catalog.kind === 'yoke' ||
    catalog.kind === 'dash' ||
    catalog.kind === 'console' ||
    catalog.kind === 'audio' ||
    catalog.kind === 'cabinlight' ||
    catalog.kind === 'fueltank' ||
    catalog.kind === 'piston' ||
    catalog.kind === 'turbine'
  ) {
    visual = buildInteriorOrFuelPart(catalog)
  } else visual = buildParachute()

  const [scaleX, scaleY, scaleZ] = partScaleXYZ(part)
  visual.position.set(...part.position)
  visual.rotation.set(
    THREE.MathUtils.degToRad(part.rotation[0]),
    THREE.MathUtils.degToRad(part.rotation[1]),
    THREE.MathUtils.degToRad(part.rotation[2]),
  )
  visual.scale.set(scaleX, scaleY, scaleZ)
  visual.userData.instanceId = part.instanceId
  visual.userData.catalogId = part.catalogId
  visual.traverse((child) => {
    child.userData.instanceId = part.instanceId
  })
  return visual
}

export function applyShellMode(root: THREE.Object3D, mode: ShellMode): void {
  root.traverse((child) => {
    if (child.name !== 'body' && child.name !== 'glass') return
    const mesh = child as THREE.Mesh
    const material = mesh.material as THREE.MeshStandardMaterial
    if (!material) return
    if (child.name === 'glass') {
      mesh.visible = mode !== 'cutaway'
      material.transparent = true
      material.opacity = mode === 'solid' ? 0.55 : 0.12
      material.depthWrite = mode === 'solid'
      material.wireframe = false
      return
    }
    if (mode === 'solid') {
      mesh.visible = true
      material.transparent = false
      material.opacity = 1
      material.depthWrite = true
      material.wireframe = false
    } else if (mode === 'xray') {
      mesh.visible = true
      material.transparent = true
      material.opacity = 0.18
      material.depthWrite = false
      material.wireframe = false
    } else {
      mesh.visible = true
      material.transparent = true
      material.opacity = 0.22
      material.depthWrite = false
      material.wireframe = true
    }
  })
}

export function buildVehicleGroup(
  body: BodyConfig,
  parts: PlacedPart[],
  options?: { glass?: boolean; shellMode?: ShellMode },
): THREE.Group {
  const root = new THREE.Group()
  root.name = 'vehicle'
  const shell = new THREE.Mesh(createBodyGeometry(body), bodyMaterial(body.material))
  shell.name = 'body'
  shell.castShadow = true
  shell.receiveShadow = true
  shell.userData.isBody = true
  root.add(shell)
  if (options?.glass !== false) {
    const glass = new THREE.Mesh(
      createGlassGeometry(body),
      new THREE.MeshStandardMaterial({
        color: '#9fd4f2',
        metalness: 0.15,
        roughness: 0.12,
        transparent: true,
        opacity: 0.55,
      }),
    )
    glass.name = 'glass'
    glass.userData.isBody = true
    root.add(glass)
  }
  for (const part of parts) {
    root.add(createPartObject(part))
  }
  applyShellMode(root, options?.shellMode ?? 'solid')
  return root
}

export function setTiltOnVehicle(root: THREE.Object3D, tiltDeg: number): void {
  const tilt = THREE.MathUtils.degToRad(tiltDeg)
  root.traverse((child) => {
    if (child.name === 'tilt') {
      child.rotation.x = tilt
    }
  })
}

export function spinVehicle(root: THREE.Object3D, amount: number, wheelSpin: number): void {
  root.traverse((child) => {
    if (child.name === 'spin') child.rotation.y += amount
    if (child.name === 'wheel') child.rotation.x += wheelSpin
  })
}

export function setLampBoost(root: THREE.Object3D, brake: number, throttle: number): void {
  const tailBoost = 0.7 + Math.min(1, Math.max(0, brake)) * 1.9 + Math.min(1, Math.max(0, throttle)) * 0.45
  root.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    const lamp = mesh.userData.lamp as 'head' | 'tail' | undefined
    if (!lamp) return
    const material = mesh.material as THREE.MeshStandardMaterial
    if (!material || !('emissiveIntensity' in material)) return
    const idle = typeof mesh.userData.lampIdle === 'number' ? mesh.userData.lampIdle : 1
    material.emissiveIntensity = lamp === 'tail' ? idle * tailBoost : idle
  })
}
