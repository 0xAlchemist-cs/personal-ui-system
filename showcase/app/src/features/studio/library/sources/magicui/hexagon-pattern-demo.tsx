import { HexagonPattern } from "../../vendor/magicui/hexagon-pattern";

export default function HexagonPatternDemo() {

  return <div className="s03-demo" data-s03="hexagon-pattern"><div className="s03-pattern"><HexagonPattern radius={32} gap={4} direction="horizontal" hexagons={[[1,1],[3,3],[5,2]]} /><h2>六边的灵感。</h2></div></div>;
}
