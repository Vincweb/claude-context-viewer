import { useEffect } from 'react'

/** The one name the tool goes by, in the page as on npm and in the terminal. */
export const PRODUCT = 'Claude Context Viewer'

/**
 * Names the browser tab after what the page shows, so two projects open side by side can be told
 * apart. `fallback` holds the place while the name is being read, or when there is none.
 */
export const useDocumentTitle = (name: string | null | undefined, fallback: string) => {
  useEffect(() => {
    document.title = name ? `${name} — ${PRODUCT}` : fallback
  }, [name, fallback])
}
