import { MotionConfig } from 'motion/react';
import { lazy, Suspense } from 'react';
import { Footer } from './components/Footer.js';
import { Header } from './components/Header.js';
import { Home } from './pages/Home.js';
import { useRoute } from './useRoute.js';
import { useTheme } from './useTheme.js';

const Demo = lazy(() => import('./pages/Demo.js'));
const Built = lazy(() => import('./pages/Built.js'));

export function App() {
  const [dark, setDark] = useTheme();
  const route = useRoute();
  return (
    <MotionConfig reducedMotion="user">
      <div className="px-5 pb-5 max-sm:px-3">
        <Header page={route.page} dark={dark} onDark={setDark} />
        <main className="min-h-[calc(100vh-110px)]">
          {route.page === 'home' && <Home dark={dark} />}
          <Suspense fallback={<p role="status" className="p-6 text-muted">Loading</p>}>
            {route.page === 'demo' && <Demo key={route.slug} dark={dark} slug={route.slug} />}
            {route.page === 'built' && <Built />}
          </Suspense>
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
