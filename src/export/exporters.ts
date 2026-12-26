import * as THREE from 'three'
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js'
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js'
import { slug } from '../storage/builds'
import { buildVehicleGroup } from '../three/geometry'
import type { BodyConfig, PlacedPart } from '../types'

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function exportRoot(body: BodyConfig, parts: PlacedPart[]): THREE.Group {
  const root = buildVehicleGroup(body, parts, { glass: false })
  root.updateMatrixWorld(true)
  return root
}

export function exportVehicleStl(body: BodyConfig, parts: PlacedPart[], name: string): void {
  const root = exportRoot(body, parts)
  const exporter = new STLExporter()
  const result = exporter.parse(root, { binary: true })
  const blob = new Blob([result], { type: 'model/stl' })
  downloadBlob(blob, `${slug(name)}.stl`)
}

export function exportVehicleObj(body: BodyConfig, parts: PlacedPart[], name: string): void {
  const root = exportRoot(body, parts)
  const exporter = new OBJExporter()
  const text = exporter.parse(root)
  const blob = new Blob([text], { type: 'text/plain' })
  downloadBlob(blob, `${slug(name)}.obj`)
}
