import { useEffect, useRef, useState } from 'react'
import type { Material } from '../catalog'
import { publicUrl } from '../publicUrl'

type Props = {
  material: Material
  hidden: boolean
}

export function Viewer({ material, hidden }: Props) {
  const panelRef = useRef<HTMLElement>(null)
  const [expanded, setExpanded] = useState(false)
  const canExpand = typeof document !== 'undefined' && document.fullscreenEnabled

  useEffect(() => {
    function sync() {
      setExpanded(document.fullscreenElement === panelRef.current)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  useEffect(() => {
    if (hidden && document.fullscreenElement === panelRef.current) {
      void document.exitFullscreen()
    }
  }, [hidden])

  async function toggleFullscreen() {
    const panel = panelRef.current
    if (!panel) return
    if (document.fullscreenElement === panel) {
      await document.exitFullscreen()
      return
    }
    try {
      await panel.requestFullscreen()
    } catch {
      setExpanded(false)
    }
  }

  const fileUrl = publicUrl(material.href)

  return (
    <section
      ref={panelRef}
      id={`panel-${material.id}`}
      role="tabpanel"
      aria-labelledby={`tab-${material.id}`}
      className="viewer"
      hidden={hidden}
    >
      <div className="viewer-bar">
        <p className="viewer-title">{material.title}</p>
        <div className="viewer-actions">
          <a className="open-file" href={fileUrl} target="_blank" rel="noopener noreferrer">
            Открыть файл
          </a>
          {canExpand && (
            <button
              type="button"
              className="fullscreen-toggle"
              aria-pressed={expanded}
              onClick={() => void toggleFullscreen()}
            >
              {expanded ? 'Свернуть' : 'На весь экран'}
            </button>
          )}
        </div>
      </div>
      <iframe
        title={material.title}
        src={material.type === 'pdf' ? `${fileUrl}#toolbar=0&navpanes=0&view=FitH` : fileUrl}
        referrerPolicy="no-referrer"
      />
    </section>
  )
}
