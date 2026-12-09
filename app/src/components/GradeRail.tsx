import type { KeyboardEvent } from 'react'
import type { HistoryMode } from '../session'

type Props = {
  grades: number[]
  grade: number
  onSelect: (grade: number, mode: HistoryMode) => void
}

export function GradeRail({ grades, grade, onSelect }: Props) {
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const index = grades.indexOf(grade)
    if (index < 0) return
    let next = index
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % grades.length
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + grades.length) % grades.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = grades.length - 1
    else return
    event.preventDefault()
    const value = grades[next]
    onSelect(value, 'replace')
    document.getElementById(`grade-${value}`)?.focus()
  }

  return (
    <nav className="grades" role="radiogroup" aria-label="Параллель" onKeyDown={onKeyDown}>
      <p className="rail-label">Параллель</p>
      {grades.map((value) => {
        const active = value === grade
        return (
          <button
            key={value}
            id={`grade-${value}`}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${value} класс`}
            tabIndex={active ? 0 : -1}
            className={active ? 'grade is-active' : 'grade'}
            data-grade={value}
            onClick={() => onSelect(value, 'push')}
          >
            {value}
          </button>
        )
      })}
    </nav>
  )
}
