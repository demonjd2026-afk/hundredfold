import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect } from 'react';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Home } from './pages/Home';
import { startTour } from './tour/tour';
import { Tour } from './tour/Tour';
import { useRoute } from './useRoute';
import { useTheme } from './useTheme';

const Demo = lazy(() => import('./pages/Demo'));
const Built = lazy(() => import('./pages/Built'));

export function App() {
  const [dark, setDark] = useTheme();
  const route = useRoute();

  // A link to #/watch plays the guided demo straight away.
  const watch = route.page === 'watch';
  useEffect(() => { if (watch) void startTour(); }, [watch]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="px-5 pb-5 max-sm:px-3">
        <Header page={watch ? 'home' : route.page} dark={dark} onDark={setDark} />
        <main className="min-h-[calc(100vh-110px)]">
          {(watch || route.page === 'home') && <Home dark={dark} />}
          <Suspense fallback={<p role="status" className="p-6 text-muted">Loading</p>}>
            {route.page === 'demo' && <Demo key={route.slug} dark={dark} slug={route.slug} />}
            {route.page === 'built' && <Built />}
          </Suspense>
        </main>
        <Footer />
      </div>
      <Tour />
    </MotionConfig>
  );
}
