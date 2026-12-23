import type { ReactNode } from 'react'
import { cx } from '../cx'
import { useT } from '../i18n'
import { setTheme, THEMES, useTheme, type Theme } from '../theme'

const ICON: Record<Theme, ReactNode> = {
  system: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20h7M12 16.5V20" />
    </>
  ),
  light: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
    </>
  ),
  dark: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
}

/** How the page is lit: as the system says, light or dark, remembered in this browser. */
export const ThemeSwitch = () => {
  const t = useT()
  const theme = useTheme()
  return (
    <div
      role="group"
      aria-label={t.theme.label}
      className="flex rounded-full border border-line bg-panel p-0.5"
    >
      {THEMES.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={theme === one}
          aria-label={t.theme.names[one]}
          title={t.theme.names[one]}
          onClick={() => setTheme(one)}
          className={cx(
            'flex items-center rounded-full px-2 py-0.5 transition-colors',
            theme === one ? 'bg-text text-bg' : 'text-muted hover:text-text',
          )}
        >
          <svg
            viewBox="0 0 24 24"
            width={13}
            height={13}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            {ICON[one]}
          </svg>
        </button>
      ))}
    </div>
  )
}
