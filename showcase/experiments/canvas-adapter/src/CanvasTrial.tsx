import type { TrialCore } from './contracts';

export interface CanvasTrialProps { core: TrialCore }

export function CanvasTrial(_props: CanvasTrialProps) {
  return (
    <main>
      <h1>M00 Canvas Adapter — A0 baseline only</h1>
      <p>Core editing and real component previews are unavailable. A1/B1 integration is pending.</p>
    </main>
  );
}
