/**
 * Новая разработка добавляется двумя шагами:
 * 1. Файлы кладутся в public/materials/<предмет>/<параллель>/<id>/.
 * 2. В public/catalog.json, в массив materials, дописывается объект.
 */

import { publicUrl } from './publicUrl'

export type Subject = {
  id: string
  title: string
}

export type MaterialType = 'html' | 'pdf'

export type Material = {
  id: string
  title: string
  subject: string
  grade: number
  type: MaterialType
  href: string
  summary?: string
}

export type Catalog = {
  subjects: Subject[]
  grades: number[]
  materials: Material[]
}

const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,80}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text) return null
  return text.slice(0, max)
}

function isSafeHref(href: string): boolean {
  if (href.length === 0 || href.length > 240) return false
  if (!href.startsWith('/materials/')) return false
  if (href.includes('\\') || href.includes('..') || href.includes('//')) return false
  if (/[\u0000-\u001f\s]/.test(href)) return false
  if (!/\.(html|pdf)$/i.test(href)) return false
  let url: URL
  try {
    url = new URL(href, 'https://library.local')
  } catch {
    return false
  }
  return url.origin === 'https://library.local' && url.pathname === href && !url.search && !url.hash
}

function parseSubjects(value: unknown): Subject[] {
  if (!Array.isArray(value)) return []
  const subjects: Subject[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (!isRecord(item) || !ID_PATTERN.test(String(item.id ?? ''))) continue
    const id = String(item.id)
    const title = cleanText(item.title, 80)
    if (!title || seen.has(id)) continue
    seen.add(id)
    subjects.push({ id, title })
  }
  return subjects
}

function parseGrades(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  const grades: number[] = []
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isInteger(item) || item < 1 || item > 11) continue
    if (!grades.includes(item)) grades.push(item)
  }
  return grades
}

function parseMaterials(
  value: unknown,
  subjects: Set<string>,
  grades: Set<number>,
): Material[] {
  if (value == null) return []
  if (!Array.isArray(value)) throw new Error('Каталог повреждён')
  const materials: Material[] = []
  const seen = new Set<string>()
  for (const item of value) {
    if (!isRecord(item)) continue
    const id = typeof item.id === 'string' ? item.id : ''
    const title = cleanText(item.title, 200)
    const subject = typeof item.subject === 'string' ? item.subject : ''
    const href = typeof item.href === 'string' ? item.href : ''
    const type = item.type === 'html' || item.type === 'pdf' ? item.type : null
    if (!ID_PATTERN.test(id) || !title || !type || seen.has(id)) continue
    if (typeof item.grade !== 'number' || !subjects.has(subject) || !grades.has(item.grade)) continue
    if (!isSafeHref(href)) continue
    if (type === 'pdf' && !href.toLowerCase().endsWith('.pdf')) continue
    if (type === 'html' && !href.toLowerCase().endsWith('.html')) continue
    const summary = cleanText(item.summary, 400) ?? undefined
    seen.add(id)
    materials.push({
      id,
      title,
      subject,
      grade: item.grade,
      type,
      href,
      summary,
    })
  }
  return materials
}

export function parseCatalog(input: unknown): Catalog {
  if (!isRecord(input)) throw new Error('Каталог повреждён')
  const subjects = parseSubjects(input.subjects)
  const grades = parseGrades(input.grades)
  if (subjects.length === 0 || grades.length === 0) throw new Error('Каталог повреждён')
  const materials = parseMaterials(
    input.materials,
    new Set(subjects.map((subject) => subject.id)),
    new Set(grades),
  )
  return { subjects, grades, materials }
}

export async function loadCatalog(): Promise<Catalog> {
  const response = await fetch(publicUrl('/catalog.json'))
  if (!response.ok) throw new Error('Каталог недоступен')
  return parseCatalog(await response.json())
}
