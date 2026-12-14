import { useLayoutEffect, useState } from 'react'
import { Monitor, Moon, Sun } from '@phosphor-icons/react'

const options = [
  ['system', 'System', Monitor],
  ['light', 'Light', Sun],
  ['dark', 'Dark', Moon],
] as const
type Preference = (typeof options)[number][0]

export function useAppearance() {
  const root = document.documentElement
  const [preference, set] = useState<Preference>(() => (root.dataset.preference as Preference) || 'system')
  const [error, warn] = useState(
    root.dataset.themeError ? 'Could not read your appearance preference. Using System.' : '',
  )
  useLayoutEffect(() => {
    const device = matchMedia('(prefers-color-scheme: dark)')
    function update() {
      root.dataset.preference = preference
      root.dataset.theme = preference === 'system' ? (device.matches ? 'dark' : 'light') : preference
      const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim()
    }
    update()
    if (preference !== 'system') return
    device.addEventListener('change', update)
    return () => device.removeEventListener('change', update)
  }, [preference])
  function choose(value: Preference) {
    set(value)
    try {
      localStorage.setItem('moneywise.theme.v1', value)
      delete root.dataset.themeError
      warn('')
    } catch {
      warn('Appearance could not be saved. This choice lasts until reload.')
    }
  }
  return { preference, choose, error }
}

export function Appearance({ preference, choose, error }: ReturnType<typeof useAppearance>) {
  return (
    <section className="appearance" aria-label="Appearance">
      <h3>Appearance</h3>
      <div className="segment" role="group" aria-label="Theme">
        {options.map(([value, label, Icon]) => (
          <button key={value} aria-pressed={value === preference} onClick={() => choose(value)}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <p className="fine">System follows your device’s light or dark setting.</p>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
