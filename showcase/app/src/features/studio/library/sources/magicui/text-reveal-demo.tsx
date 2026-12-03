import { TextReveal } from '../../vendor/magicui/text-reveal';
import { useReducedMotion } from './use-reduced-motion';
export default function TextRevealDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="text-reveal" className="w-full self-start">{reduce?<p className="mx-auto max-w-xl p-12 text-4xl font-bold">每一步 都让 想法 更加 清晰</p>:<TextReveal>每一步 都让 想法 更加 清晰</TextReveal>}<p className="py-12 text-center">真实滚动揭示 · 不替换宿主滚动</p></section>;
}
