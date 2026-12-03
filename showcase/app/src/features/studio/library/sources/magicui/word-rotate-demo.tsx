import { WordRotate } from '../../vendor/magicui/word-rotate';
import { useReducedMotion } from './use-reduced-motion';
const words = ['设计', '构建', '交付'];
export default function WordRotateDemo() {
  const reduce = useReducedMotion();
  return <section className="text-center"><p className="mb-5 text-sm">让下一步清晰可见</p><div data-effect="word-rotate" className="text-6xl font-bold">{reduce ? <h1>{words[0]}</h1> : <WordRotate words={words} duration={1400} />}</div><p className="mt-5 text-sm">{reduce ? '减少动态效果：静态首词' : '每1.4秒轮换一个词'}</p></section>;
}
