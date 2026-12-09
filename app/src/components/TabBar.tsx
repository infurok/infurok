import type { KeyboardEvent } from 'react'
import type { Material } from '../catalog'
import type { HistoryMode } from '../session'

type Props = {
  materials: Material[]
  activeId: string | null
  onActivate: (id: string | null, mode: HistoryMode) => void
  onClose: (id: string) => void
}

function tabDomId(id: string | null): string {
  return id === null ? 'tab-library' : `tab-${id}`
}

export function TabBar({ materials, activeId, onActivate, onClose }: Props) {
  const order: Array<string | null> = [null, ...materials.map((material) => material.id)]

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = order.indexOf(activeId)
    if (index < 0) return
    let next = index
    if (event.key === 'ArrowRight') next = (index + 1) % order.length
    else if (event.key === 'ArrowLeft') next = (index - 1 + order.length) % order.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = order.length - 1
    else return
    event.preventDefault()
    const id = order[next]
    onActivate(id, 'replace')
    document.getElementById(tabDomId(id))?.focus()
  }

  return (
    <div role="tablist" aria-label="Открытые разработки" className="tabs" onKeyDown={onKeyDown}>
      <div className={activeId === null ? 'tab is-active' : 'tab'}>
        <button
          id="tab-library"
          type="button"
          role="tab"
          aria-selected={activeId === null}
          aria-controls="panel-library"
          tabIndex={activeId === null ? 0 : -1}
          className="tab-main"
          onClick={() => onActivate(null, 'push')}
        >
          <span className="tab-title">Библиотека</span>
        </button>
      </div>
      {materials.map((material) => {
        const active = material.id === activeId
        return (
          <div key={material.id} className={active ? 'tab is-active' : 'tab'}>
            <button
              id={tabDomId(material.id)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`panel-${material.id}`}
              tabIndex={active ? 0 : -1}
              className="tab-main"
              title={material.title}
              onClick={() => onActivate(material.id, 'push')}
            >
              <span className="tab-title">{material.title}</span>
            </button>
            <button
              type="button"
              className="tab-close"
              aria-label={`Закрыть «${material.title}»`}
              onClick={() => onClose(material.id)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
        )
      })}
    </div>
  )
}
