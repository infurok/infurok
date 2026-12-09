import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/literata/cyrillic-500.css'
import '@fontsource/literata/latin-500.css'
import '@fontsource/literata/cyrillic-600.css'
import '@fontsource/literata/latin-600.css'
import '@fontsource/manrope/cyrillic-400.css'
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/cyrillic-500.css'
import '@fontsource/manrope/latin-500.css'
import '@fontsource/manrope/cyrillic-600.css'
import '@fontsource/manrope/latin-600.css'
import { App } from './App'
import { loadCatalog, type Catalog } from './catalog'
import './styles.css'

function Root() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    loadCatalog()
      .then((next) => {
        if (active) setCatalog(next)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  if (failed) return <p className="boot">Не удалось открыть каталог.</p>
  if (!catalog) return <p className="boot">Открываем библиотеку…</p>
  return <App catalog={catalog} />
}

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Не найден корневой элемент')

createRoot(rootElement).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
