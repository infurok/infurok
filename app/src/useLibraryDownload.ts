import { useEffect, useRef, useState } from 'react'
import { downloadLibrary, libraryIsStored, storageIsPersistent, type DownloadProgress } from './libraryCache'

type Phase = 'idle' | 'saving' | 'stored' | 'error'

export function useLibraryDownload(hrefs: string[]) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState<DownloadProgress>({ done: 0, total: 0 })
  const [note, setNote] = useState('')
  const busy = useRef(false)
  const hrefsRef = useRef(hrefs)
  const phaseRef = useRef(phase)
  hrefsRef.current = hrefs
  phaseRef.current = phase
  const hrefKey = hrefs.join('\n')

  useEffect(() => {
    let active = true
    const currentHrefs = hrefsRef.current
    Promise.all([libraryIsStored(currentHrefs), storageIsPersistent()])
      .then(([stored, persisted]) => {
        if (!active || phaseRef.current === 'saving' || phaseRef.current === 'error') return
        setPhase(stored ? 'stored' : 'idle')
        if (stored && !persisted) setNote('Браузер может очистить данные, если место закончится')
        else if (!stored) setNote('')
      })
      .catch(() => {
        if (active && phaseRef.current !== 'saving') setPhase('idle')
      })
    return () => {
      active = false
    }
  }, [hrefKey])

  async function download() {
    if (busy.current) return
    busy.current = true
    setPhase('saving')
    setNote('')
    setProgress({ done: 0, total: hrefs.length })
    try {
      const result = await downloadLibrary(hrefs, setProgress)
      if (result.quota) {
        setPhase('error')
        setNote('Не хватило места на устройстве')
        return
      }
      if (result.failed > 0 || result.saved === 0) {
        setPhase('error')
        setNote('Не удалось сохранить часть файлов')
        return
      }
      setPhase('stored')
      setNote(result.persistent ? '' : 'Браузер может очистить данные, если место закончится')
    } catch {
      setPhase('error')
      setNote('Не удалось сохранить библиотеку')
    } finally {
      busy.current = false
    }
  }

  const label =
    phase === 'saving'
      ? progress.total > 0
        ? `Загрузка ${progress.done} из ${progress.total}`
        : 'Загрузка…'
      : phase === 'stored'
        ? 'Библиотека на устройстве'
        : phase === 'error'
          ? 'Повторить загрузку'
          : 'Загрузить всю библиотеку'

  return { phase, label, note, download }
}
