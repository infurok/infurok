/** Адрес файла каталога с учётом корня сайта: `/` локально и `/infurok/` на GitHub Pages. */
export function publicUrl(href: string): string {
  const path = href.replace(/^\//, '')
  return `${import.meta.env.BASE_URL}${path}`
}
