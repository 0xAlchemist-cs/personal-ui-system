import { Ripple } from "../../vendor/magicui/ripple";

export default function RippleDemo() {

  return <div className="s03-demo" data-s03="ripple"><div className="s03-pattern"><Ripple mainCircleSize={150} mainCircleOpacity={0.24} numCircles={6} /><h2>一圈，接着一圈。</h2></div></div>;
}
