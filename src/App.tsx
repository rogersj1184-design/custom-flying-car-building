import { useEffect, useMemo, useState } from 'react'
import { BODY_MATERIALS, BODY_STYLES } from './data/bodies'
import { CATALOG, getCatalogPart } from './data/catalog'
import { PRESETS } from './data/presets'
import { exportVehicleObj, exportVehicleStl } from './export/exporters'
import { SCALE_MAX, SCALE_MIN, partAreaScale, partScaleXYZ, partUniformScale } from './data/scale'
import { analyzeVehicle, balanceCue, bodyMassKg, estimateCd, partMassKg, takeoffReadiness, usableFuelKwh } from './physics/engineering'
import { parseBuildJson } from './storage/builds'
import { useVehicleStore } from './store/vehicleStore'
import { GarageCanvas } from './three/GarageCanvas'
import { placeDroppedPart } from './three/garageDrop'
import { TestCanvas, type HudSnapshot } from './three/TestCanvas'
import type { PartCategory, ShellMode } from './types'
import { CfdGuide } from './ui/CfdGuide'
import { TouchControls } from './ui/TouchControls'
import './App.css'

const CATEGORIES: { id: PartCategory; label: string }[] = [
  { id: 'propulsion', label: 'Propulsion' },
  { id: 'energy', label: 'Energy' },
  { id: 'road', label: 'Road' },
  { id: 'aero', label: 'Aero' },
  { id: 'body', label: 'Body' },
  { id: 'interior', label: 'Interior' },
]

const SHELL_MODES: { id: ShellMode; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'cutaway', label: 'Cutaway' },
]

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  suffix?: string
}) {
  return (
    <label className="slider">
      <span>
        {label}
        <b>
          {value.toFixed(step < 0.1 ? 2 : 1)}
          {suffix ?? ''}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export default function App() {
  const store = useVehicleStore()
  const refreshSaved = useVehicleStore((s) => s.refreshSaved)
  const report = useMemo(() => analyzeVehicle(store.body, store.parts), [store.body, store.parts])
  const readiness = takeoffReadiness(report.twr)
  const balance = balanceCue(report)
  const selected = store.parts.find((part) => part.instanceId === store.selectedPartId) ?? null
  const selectedCatalog = selected ? getCatalogPart(selected.catalogId) : null
  const [category, setCategory] = useState<PartCategory>('propulsion')
  const [hud, setHud] = useState<HudSnapshot>({
    speedMph: 0,
    altitudeM: 0,
    soc: 1,
    powerKw: 0,
    onGround: true,
    tiltDeg: 90,
    crashed: false,
    twr: report.twr,
  })
  const [panel, setPanel] = useState<'body' | 'parts' | 'metrics' | 'inspect'>('parts')

  useEffect(() => {
    refreshSaved()
  }, [refreshSaved])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const state = useVehicleStore.getState()
      if (event.code === 'Delete' || event.code === 'Backspace') {
        if (state.mode === 'garage') state.deleteSelected()
      }
      if (event.code === 'KeyT' && state.mode === 'test') {
        state.setFlightMode(state.flightMode === 'hover' ? 'cruise' : 'hover')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const bodyMass = bodyMassKg(store.body)
  const liveCd = estimateCd(store.body, store.parts)

  return (
    <div className={`app ${store.mode}`}>
      <header className="topbar">
        <div className="brand">
          <strong>AeroChassis</strong>
          <span>Flying Car & eVTOL Sandbox</span>
        </div>
        <div className="mode-switch">
          <button
            type="button"
            data-testid="mode-garage"
            className={store.mode === 'garage' ? 'active' : ''}
            onClick={() => store.setMode('garage')}
          >
            Build Garage
          </button>
          <button
            type="button"
            data-testid="mode-test"
            className={store.mode === 'test' ? 'active' : ''}
            onClick={() => store.setMode('test')}
          >
            Test Airfield
          </button>
        </div>
        <div className="top-actions">
          <button type="button" onClick={() => store.saveLocal()} data-testid="save-build">
            Save
          </button>
          <button type="button" onClick={() => store.exportJson()}>
            Export JSON
          </button>
          <label className="file-btn">
            Import JSON
            <input
              type="file"
              accept="application/json"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                if (!file) return
                store.loadBuild(parseBuildJson(await file.text()))
                event.target.value = ''
              }}
            />
          </label>
          <button
            type="button"
            data-testid="export-stl"
            onClick={() => exportVehicleStl(store.body, store.parts, store.buildName)}
          >
            Export STL
          </button>
          <button
            type="button"
            data-testid="export-obj"
            onClick={() => exportVehicleObj(store.body, store.parts, store.buildName)}
          >
            Export OBJ
          </button>
          <button type="button" onClick={() => store.setCfdOpen(true)}>
            CFD guide
          </button>
        </div>
      </header>

      {store.mode === 'garage' ? (
        <div className="garage-layout">
          <aside className={`panel left ${panel === 'parts' || panel === 'body' ? 'show' : ''} ${panel === 'body' ? 'show-body' : ''} ${panel === 'parts' ? 'show-parts' : ''}`}>
            <div className="preset-row panel-shared">
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`preset-${preset.id}`}
                  onClick={() => store.loadPreset(preset.id)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
            <div className="panel-body-block">
            <h2>Chassis</h2>
            <div className="chip-row">
              {BODY_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  className={store.body.style === style.id ? 'active' : ''}
                  onClick={() => store.setBodyStyle(style.id)}
                >
                  {style.name}
                </button>
              ))}
            </div>
            <Slider
              label="Length"
              value={store.body.length}
              min={3.2}
              max={5.6}
              step={0.05}
              suffix=" m"
              onChange={(length) => store.patchBody({ length })}
            />
            <Slider
              label="Width"
              value={store.body.width}
              min={1.4}
              max={2.3}
              step={0.02}
              suffix=" m"
              onChange={(width) => store.patchBody({ width })}
            />
            <Slider
              label="Height"
              value={store.body.height}
              min={1.0}
              max={1.8}
              step={0.02}
              suffix=" m"
              onChange={(height) => store.patchBody({ height })}
            />
            <Slider
              label="Nose aero rake"
              value={store.body.noseRake}
              min={0}
              max={1}
              step={0.01}
              onChange={(noseRake) => store.patchBody({ noseRake })}
            />
            <Slider
              label="Cabin height"
              value={store.body.cabinHeight}
              min={0.15}
              max={0.85}
              step={0.01}
              onChange={(cabinHeight) => store.patchBody({ cabinHeight })}
            />
            <div className="chip-row">
              {BODY_MATERIALS.map((material) => (
                <button
                  key={material.id}
                  type="button"
                  className={store.body.material === material.id ? 'active' : ''}
                  onClick={() => store.setMaterial(material.id)}
                >
                  {material.name}
                </button>
              ))}
            </div>
            <p className="hint">
              Body mass {bodyMass.toFixed(1)} kg · Cd {liveCd.toFixed(3)}
            </p>
            </div>

            <div className="panel-parts-block">
            <div className="catalog-head">
              <h2>Parts catalog</h2>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={store.mirror}
                  onChange={(event) => store.setMirror(event.target.checked)}
                />
                Mirror L/R
              </label>
            </div>
            <div className="chip-row">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`category-${item.id}`}
                  className={category === item.id ? 'active' : ''}
                  onClick={() => setCategory(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="catalog-list">
              {CATALOG.filter((part) => part.category === category).map((part) => (
                <button
                  key={part.id}
                  type="button"
                  draggable
                  data-testid={`catalog-${part.id}`}
                  className={`catalog-item ${store.catalogId === part.id ? 'active' : ''}`}
                  onClick={() => store.setCatalogId(store.catalogId === part.id ? null : part.id)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/catalog-id', part.id)
                    store.setCatalogId(part.id)
                  }}
                >
                  <span>
                    <b>{part.shortName}</b>
                    <em className={part.era === 'Current' ? 'era current' : 'era future'}>{part.era}</em>
                  </span>
                  <small>
                    {part.massKg.toFixed(1)} kg
                    {part.maxThrustN > 0 ? ` · ${(part.maxThrustN / 9.80665).toFixed(0)} kgf` : ''}
                    {part.peakPowerKw > 0 ? ` · ${part.peakPowerKw} kW pk` : ''}
                    {part.energyDensityWhKg > 0 ? ` · ${part.energyDensityWhKg} Wh/kg` : ''}
                    {part.kind === 'fueltank'
                      ? ` · ${(part.fuelEnergyKwh * part.thermalEfficiency).toFixed(0)} kWh usable`
                      : ''}
                    {part.category === 'body'
                      ? ` · Cd ${part.dragCd >= 0 ? '+' : ''}${part.dragCd.toFixed(3)}`
                      : ''}
                  </small>
                </button>
              ))}
            </div>
            <p className="hint">
              {store.catalogId
                ? 'Click the chassis or a placed part to snap. Overlaps are blocked. Interior parts snap inside the hull.'
                : 'Select a catalog part, then click the vehicle. Mirror places a left/right pair.'}
            </p>
            {store.saved.length > 0 ? (
              <div className="saved-list">
                <h2>Saved builds</h2>
                {store.saved.map((item) => (
                  <div key={item.id} className="saved-row">
                    <button type="button" onClick={() => store.loadBuild(item.build)}>
                      {item.name}
                    </button>
                    <button type="button" onClick={() => store.deleteSaved(item.id)}>
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            </div>
          </aside>

          <main
            className="viewport"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const id = event.dataTransfer.getData('text/catalog-id') || store.catalogId
              if (!id) return
              placeDroppedPart(event.clientX, event.clientY, id)
            }}
          >
            <GarageCanvas />
            <div className={`twr-meter ${readiness.id}`} data-testid="twr-meter">
              <div className="twr-meter-top">
                <b>T/W {report.twr.toFixed(2)}</b>
                <span>{readiness.label}</span>
              </div>
              <div className="twr-bar">
                <i style={{ width: `${Math.min(100, (report.twr / 1.4) * 100)}%` }} />
              </div>
              <small>
                {report.hoverTimeMin.toFixed(1)} min flight · {report.usableEnergyKwh.toFixed(1)} kWh usable
              </small>
              <b className={`balance-cue ${balance.id}`} data-testid="balance-cue">
                {balance.id === 'none'
                  ? balance.label
                  : `${balance.label} · ${balance.offsetCm.toFixed(0)} cm`}
              </b>
            </div>
            {store.placementNotice || store.preview?.blocked ? (
              <div className="placement-banner" data-testid="placement-blocked">
                {store.placementNotice ?? store.preview?.reason}
              </div>
            ) : null}
            <div className="viewport-tools">
              <button
                type="button"
                data-testid="toggle-balance"
                className={store.showBalance ? 'active' : ''}
                onClick={() => store.setShowBalance(!store.showBalance)}
              >
                Balance
              </button>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={store.showMarkers}
                  onChange={(event) => store.setShowMarkers(event.target.checked)}
                />
                CL
              </label>
              <div className="chip-row shell-modes">
                {SHELL_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    data-testid={`shell-${mode.id}`}
                    className={store.shellMode === mode.id ? 'active' : ''}
                    onClick={() => store.setShellMode(mode.id)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              <span className="legend"><i className="cg" />CG <i className="ct" />CT <i className="cl" />CL</span>
              <input
                className="name-input"
                value={store.buildName}
                onChange={(event) => store.setBuildName(event.target.value)}
              />
            </div>
          </main>

          <aside
            className={`panel right ${panel === 'metrics' || panel === 'inspect' ? 'show' : ''} ${
              panel === 'inspect' ? 'show-inspect' : ''
            } ${panel === 'metrics' ? 'show-metrics' : ''}`}
          >
            <div className="panel-metrics-block">
            <h2>Live engineering</h2>
            <div className="metrics" data-testid="metrics-panel">
              <Metric label="Total mass" value={`${report.totalMassKg.toFixed(1)} kg`} sub={`${report.totalMassLb.toFixed(0)} lb`} />
              <Metric label="TWR" value={report.twr.toFixed(2)} sub={readiness.label} />
              <Metric label="Cd" value={report.cd.toFixed(3)} sub={`${report.frontalAreaM2.toFixed(2)} m² frontal`} />
              <Metric
                label="Disk loading"
                value={report.diskAreaM2 > 0 ? `${report.diskLoadingNm2.toFixed(0)} N/m²` : '—'}
                sub={`${report.diskAreaM2.toFixed(2)} m² disk`}
              />
              <Metric label="Hover power" value={`${report.hoverPowerKw.toFixed(1)} kW`} sub="Momentum theory" />
              <Metric label="Hover time" value={`${report.hoverTimeMin.toFixed(1)} min`} sub={`${report.usableEnergyKwh.toFixed(1)} kWh usable`} />
              <Metric label="Cruise range" value={`${report.cruiseRangeMi.toFixed(0)} mi`} sub={`${(report.cruiseSpeedMs * 2.237).toFixed(0)} mph cruise`} />
              <Metric label="Road range" value={`${report.roadRangeMi.toFixed(0)} mi`} sub="56 mph road" />
              <Metric
                label="Stall speed"
                value={report.wingAreaM2 > 0 ? `${report.stallSpeedMph.toFixed(0)} mph` : 'No wings'}
                sub={report.wingAreaM2 > 0 ? `${report.wingAreaM2.toFixed(1)} m² wing` : 'Fit a wing set'}
              />
            </div>
            <div className="checks">
              {report.checks.map((check) => (
                <div key={check.id} className={`check ${check.level}`}>
                  <b>{check.label}</b>
                  <span>{check.detail}</span>
                </div>
              ))}
            </div>
            </div>
            <div className="panel-inspect-block">
            <h2>Part inspector</h2>
            {selected && selectedCatalog ? (
              <div className="inspector" data-testid="part-inspector">
                <p>
                  <b>{selectedCatalog.name}</b>
                  <em className={selectedCatalog.era === 'Current' ? 'era current' : 'era future'}>
                    {selectedCatalog.era}
                  </em>
                </p>
                <p className="hint">{selectedCatalog.description}</p>
                <ul>
                  <li>
                    Mass {partMassKg(selected).toFixed(1)} kg
                    {partUniformScale(selected) !== 1
                      ? ` · catalog ${selectedCatalog.massKg} kg`
                      : ''}
                  </li>
                  {selectedCatalog.category === 'body' ? (
                    <li>
                      Aero Cd {selectedCatalog.dragCd >= 0 ? '+' : ''}
                      {(selectedCatalog.dragCd * partAreaScale(selected)).toFixed(3)}
                    </li>
                  ) : (
                    <>
                      <li>
                        Max thrust {(selectedCatalog.maxThrustN / 9.80665).toFixed(1)} kgf /{' '}
                        {selectedCatalog.maxThrustN.toFixed(0)} N
                      </li>
                      <li>
                        Power {selectedCatalog.continuousPowerKw} kW cont / {selectedCatalog.peakPowerKw} kW peak
                      </li>
                    </>
                  )}
                  {selectedCatalog.energyDensityWhKg > 0 ? (
                    <li>Energy density {selectedCatalog.energyDensityWhKg} Wh/kg</li>
                  ) : null}
                  {selectedCatalog.kind === 'fueltank' ? (
                    <li>
                      Usable fuel {usableFuelKwh(selected).toFixed(1)} kWh after{' '}
                      {(selectedCatalog.thermalEfficiency * 100).toFixed(0)}% thermal efficiency
                    </li>
                  ) : null}
                </ul>
                <Slider
                  label="Pos X"
                  value={selected.position[0]}
                  min={-2.4}
                  max={2.4}
                  step={0.02}
                  onChange={(x) =>
                    store.updatePart(selected.instanceId, {
                      position: [x, selected.position[1], selected.position[2]],
                    })
                  }
                />
                <Slider
                  label="Pos Y"
                  value={selected.position[1]}
                  min={0.1}
                  max={2.2}
                  step={0.02}
                  onChange={(y) =>
                    store.updatePart(selected.instanceId, {
                      position: [selected.position[0], y, selected.position[2]],
                    })
                  }
                />
                <Slider
                  label="Pos Z"
                  value={selected.position[2]}
                  min={-2.8}
                  max={2.8}
                  step={0.02}
                  onChange={(z) =>
                    store.updatePart(selected.instanceId, {
                      position: [selected.position[0], selected.position[1], z],
                    })
                  }
                />
                <Slider
                  label="Pitch"
                  value={selected.rotation[0]}
                  min={-180}
                  max={180}
                  step={1}
                  suffix="°"
                  onChange={(pitch) =>
                    store.updatePart(selected.instanceId, {
                      rotation: [pitch, selected.rotation[1], selected.rotation[2]],
                    })
                  }
                />
                <Slider
                  label="Yaw"
                  value={selected.rotation[1]}
                  min={-180}
                  max={180}
                  step={1}
                  suffix="°"
                  onChange={(yaw) =>
                    store.updatePart(selected.instanceId, {
                      rotation: [selected.rotation[0], yaw, selected.rotation[2]],
                    })
                  }
                />
                <Slider
                  label="Roll"
                  value={selected.rotation[2]}
                  min={-180}
                  max={180}
                  step={1}
                  suffix="°"
                  onChange={(roll) =>
                    store.updatePart(selected.instanceId, {
                      rotation: [selected.rotation[0], selected.rotation[1], roll],
                    })
                  }
                />
                <Slider
                  label="Scale"
                  value={partUniformScale(selected)}
                  min={SCALE_MIN}
                  max={SCALE_MAX}
                  step={0.05}
                  suffix="x"
                  onChange={(scale) =>
                    store.updatePart(selected.instanceId, {
                      scaleX: scale,
                      scaleY: scale,
                      scaleZ: scale,
                    })
                  }
                />
                <Slider
                  label="Scale X"
                  value={partScaleXYZ(selected)[0]}
                  min={SCALE_MIN}
                  max={SCALE_MAX}
                  step={0.05}
                  suffix="x"
                  onChange={(scaleX) => store.updatePart(selected.instanceId, { scaleX })}
                />
                <Slider
                  label="Scale Y"
                  value={partScaleXYZ(selected)[1]}
                  min={SCALE_MIN}
                  max={SCALE_MAX}
                  step={0.05}
                  suffix="x"
                  onChange={(scaleY) => store.updatePart(selected.instanceId, { scaleY })}
                />
                <Slider
                  label="Scale Z"
                  value={partScaleXYZ(selected)[2]}
                  min={SCALE_MIN}
                  max={SCALE_MAX}
                  step={0.05}
                  suffix="x"
                  onChange={(scaleZ) => store.updatePart(selected.instanceId, { scaleZ })}
                />
                {selectedCatalog.kind === 'wing' ? (
                  <>
                    <Slider
                      label="Span"
                      value={selected.spanM ?? selectedCatalog.defaultSpanM}
                      min={3.2}
                      max={10}
                      step={0.05}
                      suffix=" m"
                      onChange={(spanM) => store.updatePart(selected.instanceId, { spanM })}
                    />
                    <Slider
                      label="Chord"
                      value={selected.chordM ?? selectedCatalog.defaultChordM}
                      min={0.6}
                      max={1.8}
                      step={0.02}
                      suffix=" m"
                      onChange={(chordM) => store.updatePart(selected.instanceId, { chordM })}
                    />
                    {selectedCatalog.foldable ? (
                      <button
                        type="button"
                        onClick={() => store.updatePart(selected.instanceId, { folded: !selected.folded })}
                      >
                        {selected.folded ? 'Unfold wings' : 'Fold wings'}
                      </button>
                    ) : null}
                  </>
                ) : null}
                <button type="button" className="danger" data-testid="delete-part" onClick={() => store.deleteSelected()}>
                  Delete part
                </button>
              </div>
            ) : (
              <p className="hint">Click a placed part to inspect mass, pose, and scale.</p>
            )}
            </div>
          </aside>
        </div>
      ) : (
        <div className="test-layout">
          <TestCanvas onHud={setHud} />
          <div className="hud" data-testid="flight-hud">
            <div>
              <b>{hud.speedMph.toFixed(0)}</b>
              <span>mph</span>
            </div>
            <div>
              <b>{hud.altitudeM.toFixed(1)}</b>
              <span>m AGL</span>
            </div>
            <div>
              <b>{(hud.soc * 100).toFixed(0)}%</b>
              <span>SOC</span>
            </div>
            <div>
              <b>{hud.powerKw.toFixed(0)}</b>
              <span>kW</span>
            </div>
            <div>
              <b>{hud.twr.toFixed(2)}</b>
              <span>TWR</span>
            </div>
            <div>
              <b>{hud.onGround ? 'GND' : 'AIR'}</b>
              <span>{hud.tiltDeg.toFixed(0)}° tilt</span>
            </div>
          </div>
          <div className="help-card">
            Desktop: W/S throttle, A/D steer or roll, I/K pitch, Q/E yaw, T tilt, Backspace reset.
            {report.twr < 1
              ? ' This build cannot hover — use the runway and wings.'
              : ' Hover tilt plus throttle for VTOL.'}
            {hud.crashed ? ' Hard landing — press Backspace to reset.' : ''}
          </div>
          <TouchControls />
        </div>
      )}

      <nav className={`mobile-tabs ${store.mode === 'test' ? 'hidden' : ''}`}>
        <button type="button" className={panel === 'body' ? 'active' : ''} onClick={() => setPanel('body')}>
          Body
        </button>
        <button type="button" className={panel === 'parts' ? 'active' : ''} onClick={() => setPanel('parts')}>
          Parts
        </button>
        <button type="button" className={panel === 'metrics' ? 'active' : ''} onClick={() => setPanel('metrics')}>
          Metrics
        </button>
        <button type="button" className={panel === 'inspect' ? 'active' : ''} onClick={() => setPanel('inspect')}>
          Inspect
        </button>
      </nav>
      <CfdGuide />
    </div>
  )
}

function Metric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <b>{value}</b>
      <small>{sub}</small>
    </div>
  )
}
