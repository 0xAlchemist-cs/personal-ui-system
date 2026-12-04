import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PreviewApp } from './PreviewApp';
import { PreviewCheck } from './PreviewCheck';
import './preview.css';

const query = new URLSearchParams(location.search);
createRoot(document.getElementById('root')!).render(<StrictMode>{query.get('check') === '1' ? <PreviewCheck /> : <PreviewApp id={query.get('id') ?? ''} />}</StrictMode>);
