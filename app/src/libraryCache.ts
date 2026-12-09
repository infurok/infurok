import { publicUrl } from './publicUrl'

/**
 * Имя кэша совпадает с runtimeCaching в vite.config.ts.
 * Сервис-воркер читает отсюда материалы, когда сети нет.
 */
const CACHE_NAME = 'materials'
const MARK_KEY = 'metodichka-library-v1'
const MAX_FILES = 800

export type DownloadProgress = {
  done: number
  total: number
}

export type DownloadResult = {
  saved: number
  failed: number
  persistent: boolean
  quota: boolean
}

type JobKind = 'html' | 'css' | 'file'

type Job = {
  url: string
  kind: JobKind
}

type LibraryMark = {
  hrefs: string[]
  urls: string[]
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export async function storageIsPersistent(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) ?? false
  } catch {
    return false
  }
}

export async function libraryIsStored(hrefs: string[]): Promise<boolean> {
  if (hrefs.length === 0 || !('caches' in window)) return false
  const mark = readMark()
  if (!mark || !sameList(mark.hrefs, hrefs) || mark.urls.length === 0) return false
  const cache = await caches.open(CACHE_NAME)
  for (const url of mark.urls) {
    if (!(await cache.match(url))) return false
  }
  return true
}

export async function downloadLibrary(
  hrefs: string[],
  onProgress: (progress: DownloadProgress) => void,
): Promise<DownloadResult> {
  const persistentPromise = requestPersistentStorage()
  if (hrefs.length === 0 || !('caches' in window)) {
    return { saved: 0, failed: hrefs.length === 0 ? 0 : hrefs.length, persistent: await persistentPromise, quota: false }
  }

  const cache = await caches.open(CACHE_NAME)
  const seen = new Set<string>()
  const queue: Job[] = []
  let truncated = false

  const enqueue = (url: string) => {
    if (!isMaterialUrl(url) || seen.has(url)) return
    if (seen.size >= MAX_FILES) {
      truncated = true
      return
    }
    seen.add(url)
    queue.push({ url, kind: kindFor(url) })
  }

  for (const href of hrefs) enqueue(absoluteUrl(href))

  let done = 0
  let saved = 0
  let failed = 0
  let quota = false
  const stored: string[] = []
  onProgress({ done, total: queue.length })

  while (queue.length > 0) {
    const job = queue.shift()
    if (!job) break
    try {
      const response = await fetch(job.url, { cache: 'reload', credentials: 'same-origin' })
      if (!response.ok || response.type !== 'basic') {
        failed += 1
      } else {
        const contentType = response.headers.get('content-type') ?? ''
        if (job.kind === 'html' || contentType.includes('text/html')) {
          const html = await response.clone().text()
          for (const extra of urlsFromHtml(html, job.url)) enqueue(extra)
        } else if (job.kind === 'css' || contentType.includes('text/css')) {
          const css = await response.clone().text()
          for (const extra of urlsFromCss(css, job.url)) enqueue(extra)
        }
        try {
          await cache.put(job.url, response)
        } catch (error) {
          if (isQuotaError(error)) throw error
          if (!(await cache.match(job.url))) throw error
        }
        stored.push(job.url)
        saved += 1
      }
    } catch (error) {
      failed += 1
      if (isQuotaError(error)) {
        quota = true
        break
      }
    }
    done += 1
    onProgress({ done, total: done + queue.length })
  }

  if (truncated) failed += 1
  const persistent = await persistentPromise
  if (failed === 0 && saved > 0 && !truncated) {
    writeMark({ hrefs, urls: stored })
  } else {
    clearMark()
  }

  return { saved, failed, persistent, quota }
}

function absoluteUrl(href: string): string {
  return new URL(publicUrl(href), location.origin).href
}

function isMaterialUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.origin === location.origin && parsed.pathname.includes('/materials/')
  } catch {
    return false
  }
}

function kindFor(url: string): JobKind {
  const path = new URL(url).pathname.toLowerCase()
  if (path.endsWith('.html') || path.endsWith('.htm')) return 'html'
  if (path.endsWith('.css')) return 'css'
  return 'file'
}

function isSkippable(value: string): boolean {
  const text = value.trim().toLowerCase()
  return (
    text.length === 0 ||
    text.startsWith('#') ||
    text.startsWith('data:') ||
    text.startsWith('blob:') ||
    text.startsWith('javascript:') ||
    text.startsWith('mailto:')
  )
}

function toMaterialUrl(value: string, base: string): string | null {
  if (isSkippable(value)) return null
  try {
    const url = new URL(value, base)
    url.hash = ''
    return isMaterialUrl(url.href) ? url.href : null
  } catch {
    return null
  }
}

export function urlsFromCss(css: string, base: string): string[] {
  const found: string[] = []
  const pattern = /url\(\s*(['"]?)([^'")]+)\1\s*\)/gi
  for (const match of css.matchAll(pattern)) {
    const next = toMaterialUrl(match[2] ?? '', base)
    if (next) found.push(next)
  }
  const imports = /@import\s+(?:url\(\s*)?(['"])([^'"]+)\1/gi
  for (const match of css.matchAll(imports)) {
    const next = toMaterialUrl(match[2] ?? '', base)
    if (next) found.push(next)
  }
  return found
}

function urlsFromSrcset(value: string, base: string): string[] {
  const found: string[] = []
  for (const part of value.split(',')) {
    const candidate = part.trim().split(/\s+/)[0] ?? ''
    const next = toMaterialUrl(candidate, base)
    if (next) found.push(next)
  }
  return found
}

function urlsFromHtml(html: string, pageUrl: string): string[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const found: string[] = []
  const add = (value: string | null) => {
    if (!value) return
    const next = toMaterialUrl(value, pageUrl)
    if (next && next !== pageUrl) found.push(next)
  }

  doc.querySelectorAll('link[href]').forEach((node) => {
    const rel = (node.getAttribute('rel') ?? '').toLowerCase().split(/\s+/)
    const useful = rel.includes('stylesheet') || rel.includes('icon') || rel.includes('preload') || rel.includes('modulepreload')
    if (useful) add(node.getAttribute('href'))
  })
  doc
    .querySelectorAll('script[src], img[src], audio[src], video[src], track[src], embed[src], iframe[src], source[src]')
    .forEach((node) => add(node.getAttribute('src')))
  doc.querySelectorAll('object[data]').forEach((node) => add(node.getAttribute('data')))
  doc.querySelectorAll('image[href], use[href]').forEach((node) => add(node.getAttribute('href')))
  doc.querySelectorAll('img[srcset], source[srcset]').forEach((node) => {
    found.push(...urlsFromSrcset(node.getAttribute('srcset') ?? '', pageUrl))
  })
  doc.querySelectorAll('style').forEach((node) => {
    found.push(...urlsFromCss(node.textContent ?? '', pageUrl))
  })
  doc.querySelectorAll('[style]').forEach((node) => {
    found.push(...urlsFromCss(node.getAttribute('style') ?? '', pageUrl))
  })
  return found
}

function sameList(left: string[], right: string[]): boolean {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((item, index) => item === b[index])
}

function readMark(): LibraryMark | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(MARK_KEY) ?? 'null')
    if (!parsed || typeof parsed !== 'object') return null
    const record = parsed as { hrefs?: unknown; urls?: unknown }
    if (!Array.isArray(record.hrefs) || !Array.isArray(record.urls)) return null
    if (!record.hrefs.every((item) => typeof item === 'string')) return null
    if (!record.urls.every((item) => typeof item === 'string')) return null
    return { hrefs: record.hrefs, urls: record.urls }
  } catch {
    return null
  }
}

function writeMark(mark: LibraryMark): void {
  try {
    localStorage.setItem(MARK_KEY, JSON.stringify(mark))
  } catch {
    // Память браузера всё равно заполнена. Метка нужна только для подписи кнопки.
  }
}

function clearMark(): void {
  try {
    localStorage.removeItem(MARK_KEY)
  } catch {
    // Нет доступа к localStorage — кнопка просто предложит загрузку снова.
  }
}

function isQuotaError(error: unknown): boolean {
  return error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
}
