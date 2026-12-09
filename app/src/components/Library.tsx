import { useEffect, useState } from 'react'
import type { Material } from '../catalog'

type Props = {
  subjectTitle: string
  grade: number
  materials: Material[]
  hidden: boolean
  onOpen: (id: string) => void
}

function countLabel(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return `${count} разработка`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} разработки`
  return `${count} разработок`
}

export function Library({ subjectTitle, grade, materials, hidden, onOpen }: Props) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    setQuery('')
  }, [subjectTitle, grade])

  const needle = query.trim().toLowerCase()
  const visible = needle
    ? materials.filter((material) => material.title.toLowerCase().includes(needle))
    : materials

  return (
    <section
      id="panel-library"
      role="tabpanel"
      aria-labelledby="tab-library"
      className="library"
      hidden={hidden}
    >
      <div className="library-head">
        <div>
          <h1>
            {subjectTitle}
            <span className="heading-grade"> · {grade} класс</span>
          </h1>
          <p className="count">{countLabel(needle ? visible.length : materials.length)}</p>
        </div>
        {materials.length > 0 && (
          <label className="search">
            <span className="sr-only">Название в этом разделе</span>
            <input
              type="search"
              placeholder="Название в этом разделе"
              value={query}
              autoComplete="off"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
      </div>
      {materials.length === 0 ? (
        <p className="empty" role="status">
          В этом разделе пока нет разработок.
        </p>
      ) : visible.length === 0 ? (
        <p className="empty" role="status">
          Нет разработок с таким названием.
        </p>
      ) : (
        <ul className="cards">
          {visible.map((material) => (
            <li key={material.id}>
              <button type="button" className="card" data-material={material.id} onClick={() => onOpen(material.id)}>
                <span className="badge">{material.type === 'html' ? 'HTML' : 'PDF'}</span>
                <span className="card-title">{material.title}</span>
                {material.summary && <span className="card-summary">{material.summary}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
