import { OrbitingCircles } from '../../vendor/magicui/orbiting-circles';
export default function OrbitingCirclesDemo() {
  return <div className="s03-demo" data-s03="orbiting-circles"><div className="s03-orbit"><h2>Ideas</h2><OrbitingCircles radius={120} iconSize={48} duration={12} speed={1}>{['A', 'B', 'C'].map(letter => <span key={letter}>{letter}</span>)}</OrbitingCircles><OrbitingCircles radius={65} iconSize={32} duration={12} speed={2} reverse><span>+</span><span>↗</span></OrbitingCircles></div></div>;
}
