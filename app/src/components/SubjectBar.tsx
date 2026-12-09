import type { KeyboardEvent } from 'react'
import type { Subject } from '../catalog'
import type { HistoryMode } from '../session'

type Props = {
  subjects: Subject[]
  subjectId: string
  onSelect: (subjectId: string, mode: HistoryMode) => void
}

export function SubjectBar({ subjects, subjectId, onSelect }: Props) {
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = subjects.findIndex((subject) => subject.id === subjectId)
    if (index < 0) return
    let next = index
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % subjects.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + subjects.length) % subjects.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = subjects.length - 1
    else return
    event.preventDefault()
    const id = subjects[next].id
    onSelect(id, 'replace')
    document.getElementById(`subject-${id}`)?.focus()
  }

  return (
    <div role="radiogroup" aria-label="Предмет" className="subjects" onKeyDown={onKeyDown}>
      {subjects.map((subject) => {
        const active = subject.id === subjectId
        return (
          <button
            key={subject.id}
            id={`subject-${subject.id}`}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            className={active ? 'subject is-active' : 'subject'}
            data-subject={subject.id}
            onClick={() => onSelect(subject.id, 'push')}
          >
            {subject.title}
          </button>
        )
      })}
    </div>
  )
}
