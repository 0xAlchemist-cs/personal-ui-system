import { InteractiveGridPattern } from "../../vendor/magicui/interactive-grid-pattern";

export default function InteractiveGridPatternDemo() {

  return <div className="s03-demo" data-s03="interactive-grid-pattern"><div className="s03-pattern"><InteractiveGridPattern width={40} height={40} squares={[20,10]} /><h2>把指针移到网格上。</h2></div></div>;
}
