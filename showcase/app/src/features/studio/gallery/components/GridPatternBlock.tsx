import type { Json } from '../../document/types';
import { GridPattern } from '../../library/vendor/magicui/grid-pattern';
import './grid-pattern-block.css';

export function GridPatternBlock({ props }: { props: Record<string, Json> }) {
  return <section className="sg-grid-block">
    <GridPattern width={Number(props.spacing)} height={Number(props.spacing)} className="sg-grid-block-pattern" />
    <div className="sg-grid-block-copy">
      <h2>{String(props.title)}</h2>
      {props.description && <p>{String(props.description)}</p>}
    </div>
  </section>;
}
