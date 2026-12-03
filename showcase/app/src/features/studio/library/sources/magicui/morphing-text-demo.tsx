import { MorphingText } from '../../vendor/magicui/morphing-text';
import { useReducedMotion } from './use-reduced-motion';
const texts = ['设计', '构建', '分享'];
export default function MorphingTextDemo() {
  const reduce = useReducedMotion();
  return <div className="s03-demo" data-s03="morphing-text"><div className="w-full" role="img" aria-label="设计、构建、分享轮流变形">{reduce ? <h2 className="text-center text-4xl">设计 · 构建 · 分享</h2> : <MorphingText texts={texts} />}</div></div>;
}
