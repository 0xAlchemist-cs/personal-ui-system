import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { CanvasTrial } from './CanvasTrial';
import { trialCore } from './core/index';

createRoot(document.getElementById('root')!).render(
  <StrictMode><CanvasTrial core={trialCore} /></StrictMode>,
);
