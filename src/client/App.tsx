import { lazy, Suspense, useEffect } from 'react'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { ProjectsView } from './components/ProjectsView'
import { Welcome } from './components/Welcome'
import { useT } from './i18n'
import { useRoute } from './router'
import { useWatch } from './watch'

/**
 * The three deep pages, fetched when first opened: the picker and the list of projects are what a
 * visit starts on, and they should not wait for the chart, the layers and the memory checks.
 */
const ProjectView = lazy(() =>
  import('./components/ProjectView').then((module) => ({ default: module.ProjectView })),
)
const SessionView = lazy(() =>
  import('./components/SessionView').then((module) => ({ default: module.SessionView })),
)
const CleanupView = lazy(() =>
  import('./components/CleanupView').then((module) => ({ default: module.CleanupView })),
)

export const App = () => {
  const route = useRoute()
  const t = useT()
  // Opened for whichever folder the URL names, and left open: the picker has none to follow.
  const watch = useWatch(route.home)

  // A project route without a folder cannot mean anything; send it to the picker.
  const view = route.view !== 'welcome' && !route.home ? 'welcome' : route.view

  // A project and a session name the tab themselves, once they know what they show.
  useEffect(() => {
    if (view !== 'project' && view !== 'session') document.title = t.titles[view]
  }, [t, view])

  return (
    <div className="flex min-h-full flex-col">
      <Header route={route} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        <Suspense fallback={null}>
          {view === 'welcome' && <Welcome />}
          {view === 'projects' && <ProjectsView home={route.home} watch={watch} />}
          {view === 'project' && (
            <ProjectView home={route.home} slug={route.slug} tab={route.tab} />
          )}
          {view === 'cleanup' && <CleanupView home={route.home} />}
          {view === 'session' && <SessionView home={route.home} slug={route.slug} id={route.id} />}
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
