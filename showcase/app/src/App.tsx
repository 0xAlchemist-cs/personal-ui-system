import { useEffect, useState } from 'react';
import { StudioApp } from './features/studio/StudioApp';
import { parseStudioHash } from './features/studio/navigation/routes';

/** M08: the studio shell owns the hash; #/examples/members keeps the legacy page on its original path. */
export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return <StudioApp parsed={parseStudioHash(hash)} />;
}
