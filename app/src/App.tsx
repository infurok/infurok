import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Catalog, Material } from './catalog'
import { GradeRail } from './components/GradeRail'
import { Library } from './components/Library'
import { SubjectBar } from './components/SubjectBar'
import { TabBar } from './components/TabBar'
import { Viewer } from './components/Viewer'
import {
  readStoredTabs,
  resolveLocation,
  storeTabs,
  writeLocation,
  type HistoryMode,
  type LibraryLocation,
} from './session'
import { useInstallPrompt } from './useInstallPrompt'
import { useLibraryDownload } from './useLibraryDownload'

const ACCENTS: Record<string, string> = {
  informatika: '#1a5c4e',
  algebra: '#8a3f22',
  geometriya: '#243f68',
  vis: '#5c3f6e',
}

export function App({ catalog }: { catalog: Catalog }) {
  const [location, setLocation] = useState<LibraryLocation>(() =>
    resolveLocation(catalog, readStoredTabs(), new URLSearchParams(window.location.search)),
  )
  const locationRef = useRef(location)
  const { canInstall, install } = useInstallPrompt()
  const libraryHrefs = useMemo(() => catalog.materials.map((material) => material.href), [catalog])
  const library = useLibraryDownload(libraryHrefs)

  const materialsById = useMemo(() => {
    const map = new Map<string, Material>()
    for (const material of catalog.materials) map.set(material.id, material)
    return map
  }, [catalog])

  useEffect(() => {
    storeTabs(locationRef.current.openIds)
    writeLocation(locationRef.current, 'replace')
  }, [])

  useEffect(() => {
    function onPop() {
      const next = resolveLocation(catalog, readStoredTabs(), new URLSearchParams(window.location.search))
      locationRef.current = next
      storeTabs(next.openIds)
      setLocation(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [catalog])

  const active = location.activeId ? materialsById.get(location.activeId) ?? null : null
  const openMaterials = location.openIds.flatMap((id) => {
    const material = materialsById.get(id)
    return material ? [material] : []
  })
  const subject = catalog.subjects.find((item) => item.id === location.subjectId) ?? catalog.subjects[0]
  const section = catalog.materials.filter(
    (material) => material.subject === location.subjectId && material.grade === location.grade,
  )

  useEffect(() => {
    document.title = active
      ? `${active.title} — Методичка`
      : `${subject.title}, ${location.grade} класс — Методичка`
  }, [active, subject.title, location.grade])

  function commit(recipe: (current: LibraryLocation) => LibraryLocation, mode: HistoryMode) {
    const next = recipe(locationRef.current)
    locationRef.current = next
    storeTabs(next.openIds)
    setLocation(next)
    writeLocation(next, mode)
  }

  function openMaterial(id: string) {
    commit(
      (current) => ({
        ...current,
        openIds: current.openIds.includes(id) ? current.openIds : [...current.openIds, id],
        activeId: id,
      }),
      'push',
    )
  }

  const accent = ACCENTS[location.subjectId] ?? '#1e1a16'

  return (
    <div className="app" style={{ '--accent': accent } as CSSProperties}>
      <a className="skip" href="#stage">
        К содержимому
      </a>
      <header className="header">
        <button type="button" className="brand" onClick={() => commit((current) => ({ ...current, activeId: null }), 'push')}>
          Методичка
        </button>
        <SubjectBar
          subjects={catalog.subjects}
          subjectId={location.subjectId}
          onSelect={(subjectId, mode) =>
            commit(
              (current) => ({
                ...current,
                subjectId,
                activeId: subjectId === current.subjectId ? current.activeId : null,
              }),
              mode,
            )
          }
        />
        <div className="header-actions">
          <div className="header-buttons">
            <button
              type="button"
              className={library.phase === 'stored' ? 'install is-stored' : 'install'}
              onClick={() => void library.download()}
              disabled={library.phase === 'saving'}
              aria-busy={library.phase === 'saving'}
              title={library.phase === 'stored' ? 'Нажмите, чтобы обновить копию' : undefined}
            >
              {library.label}
            </button>
            {canInstall && (
              <button type="button" className="install" onClick={() => void install()}>
                Установить
              </button>
            )}
          </div>
          {library.note ? (
            <p className="cache-note" role="status">
              {library.note}
            </p>
          ) : null}
        </div>
      </header>
      <GradeRail
        grades={catalog.grades}
        grade={location.grade}
        onSelect={(grade, mode) =>
          commit(
            (current) => ({
              ...current,
              grade,
              activeId: grade === current.grade ? current.activeId : null,
            }),
            mode,
          )
        }
      />
      <main className="main" id="stage" tabIndex={-1}>
        <TabBar
          materials={openMaterials}
          activeId={active ? location.activeId : null}
          onActivate={(id, mode) => commit((current) => ({ ...current, activeId: id }), mode)}
          onClose={(id) =>
            commit(
              (current) => ({
                ...current,
                openIds: current.openIds.filter((item) => item !== id),
                activeId: current.activeId === id ? null : current.activeId,
              }),
              'push',
            )
          }
        />
        <div className="stage">
          <Library
            subjectTitle={subject.title}
            grade={location.grade}
            materials={section}
            hidden={active !== null}
            onOpen={openMaterial}
          />
          {openMaterials.map((material) => (
            <Viewer key={material.id} material={material} hidden={material.id !== location.activeId} />
          ))}
        </div>
      </main>
    </div>
  )
}
