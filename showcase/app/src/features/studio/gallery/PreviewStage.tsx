import { useEffect, useRef, useState } from 'react';
import type { ComponentDefinition, Json, PresetId } from '../document/types';
import { StudioPreviewProvider } from '../StudioPreviewProvider';
import { PreviewRuntime } from './runtime';

export function PreviewStage({ definition, props, presetId, capture = false }: {
  definition: ComponentDefinition; props: Record<string, Json>; presetId: PresetId; capture?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(query.matches);
    const visibility = () => setDocumentVisible(document.visibilityState === 'visible');
    update(); visibility();
    query.addEventListener('change', update);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(entries => setVisible(entries[0]!.isIntersecting));
    observer.observe(ref.current!);
    return () => { observer.disconnect(); query.removeEventListener('change', update); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  return <div ref={ref} className={capture ? 'sg-capture' : 'sg-stage'} data-preview={definition.id}>
    <StudioPreviewProvider presetId={presetId}>
      <PreviewRuntime value={{ active: !capture && visible && documentVisible, reducedMotion }}>
        <div className="sg-preview-content">{definition.render(props, 'preview')}</div>
      </PreviewRuntime>
    </StudioPreviewProvider>
  </div>;
}
