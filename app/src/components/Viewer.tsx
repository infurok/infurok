import type { Material } from '../catalog'
import { publicUrl } from '../publicUrl'

type Props = {
  material: Material
  hidden: boolean
}

export function Viewer({ material, hidden }: Props) {
  return (
    <section
      id={`panel-${material.id}`}
      role="tabpanel"
      aria-labelledby={`tab-${material.id}`}
      className="viewer"
      hidden={hidden}
    >
      <div className="viewer-bar">
        <p className="viewer-title">{material.title}</p>
        <a className="open-file" href={publicUrl(material.href)} target="_blank" rel="noopener noreferrer">
          Открыть файл
        </a>
      </div>
      <iframe
        title={material.title}
        src={
          material.type === 'pdf'
            ? `${publicUrl(material.href)}#toolbar=0&navpanes=0&view=FitH`
            : publicUrl(material.href)
        }
        referrerPolicy="no-referrer"
      />
    </section>
  )
}
