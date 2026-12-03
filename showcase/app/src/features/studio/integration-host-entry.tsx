import { createRoot } from 'react-dom/client';
import { StudioWorkbenchHost } from './StudioWorkbenchHost';
import { ShowcaseThemeProvider } from '../../theme/ShowcaseThemeProvider';
import { groupingInput } from './cart/transitions';
import * as preferences from './storage/preferences';
import * as projects from './storage/projects';
import '../../components/shell.css';

/**
 * Browser-check entry for integration-browser-check.mjs. A real module under the project root
 * resolves bare imports through the normal dev-server resolver; the page itself only references
 * this file, so no inline html-proxy module ever needs to resolve bare specifiers.
 */
const api = { ...projects, ...preferences, groupingInput };
(window as unknown as { api: typeof api }).api = api;

const root = document.getElementById('root');
if (!root) throw new Error('integration host root element is missing');
createRoot(root).render(<ShowcaseThemeProvider><StudioWorkbenchHost /></ShowcaseThemeProvider>);
