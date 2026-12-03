import { GridPattern } from "../../vendor/magicui/grid-pattern";

export default function GridPatternDemo() {

  return <div className="s03-demo" data-s03="grid-pattern"><div className="s03-pattern"><GridPattern squares={[[1,1],[4,4],[7,2]]} /><h2>留白，也有秩序。</h2></div></div>;
}
