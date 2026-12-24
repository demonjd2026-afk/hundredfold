import { useEffect, useState } from 'react';

export type Route = { page: 'home' } | { page: 'demo'; slug: string | undefined } | { page: 'built' } | { page: 'watch' };

/** Hash routes keep every page working on plain file hosting. */
function read(): Route {
  const [page, slug] = location.hash.replace(/^#\/?/, '').split('/');
  if (page === 'demo') return { page, slug };
  if (page === 'built' || page === 'watch') return { page };
  return { page: 'home' };
}

const TITLES = { home: 'Hundredfold: your code compiles, your customer pays 100 times too much', demo: 'Live demo | Hundredfold', watch: 'Guided demo | Hundredfold', built: 'How it was built | Hundredfold' };

export function useRoute(): Route {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const change = () => { setRoute(read()); scrollTo({ top: 0, behavior: 'instant' }); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => { document.title = TITLES[route.page]; }, [route.page]);
  return route;
}
