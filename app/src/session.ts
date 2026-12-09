import type { Catalog } from './catalog'

export type HistoryMode = 'push' | 'replace'

export type LibraryLocation = {
  subjectId: string
  grade: number
  openIds: string[]
  activeId: string | null
}

const TABS_KEY = 'metodichka-tabs'
const DEFAULT_GRADE = 7

export function readStoredTabs(): string[] {
  try {
    const raw = sessionStorage.getItem(TABS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

export function storeTabs(ids: string[]): void {
  sessionStorage.setItem(TABS_KEY, JSON.stringify(ids))
}

export function resolveLocation(
  catalog: Catalog,
  storedIds: string[],
  params: URLSearchParams,
): LibraryLocation {
  const subjectIds = new Set(catalog.subjects.map((subject) => subject.id))
  const grades = new Set(catalog.grades)
  const known = new Set(catalog.materials.map((material) => material.id))

  const requestedSubject = params.get('subject')
  const subjectId =
    requestedSubject && subjectIds.has(requestedSubject)
      ? requestedSubject
      : catalog.subjects[0].id

  const requestedGrade = Number(params.get('grade'))
  const grade = grades.has(requestedGrade)
    ? requestedGrade
    : grades.has(DEFAULT_GRADE)
      ? DEFAULT_GRADE
      : catalog.grades[0]

  const openIds: string[] = []
  for (const id of storedIds) {
    if (known.has(id) && !openIds.includes(id)) openIds.push(id)
  }

  const doc = params.get('doc')
  let activeId: string | null = null
  if (doc && known.has(doc)) {
    if (!openIds.includes(doc)) openIds.push(doc)
    activeId = doc
  }

  return { subjectId, grade, openIds, activeId }
}

export function writeLocation(location: LibraryLocation, mode: HistoryMode): void {
  const params = new URLSearchParams()
  params.set('subject', location.subjectId)
  params.set('grade', String(location.grade))
  if (location.activeId) params.set('doc', location.activeId)
  const next = `${window.location.pathname}?${params.toString()}`
  const current = `${window.location.pathname}${window.location.search}`
  if (next === current) return
  if (mode === 'push') history.pushState(null, '', next)
  else history.replaceState(null, '', next)
}
