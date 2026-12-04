import Text3DFlip from '../../vendor/magicui/text-3d-flip';
import { useReducedMotion } from './use-reduced-motion';
export default function Text3DFlipDemo() {
  const reduce = useReducedMotion();
  return <section className="text-center"><div data-effect="text-3d-flip">{reduce ? <p className="text-5xl font-semibold">Build with care</p> : <Text3DFlip className="justify-center text-5xl font-semibold" rotateDirection="top" staggerDuration={0.04} transition={{ type: 'spring', damping: 25, stiffness: 160 }}>Build with care</Text3DFlip>}</div><p className="mt-8 text-sm">{reduce ? '减少动态效果：保留完整文字' : '悬停或聚焦文字，逐字翻转'}</p></section>;
}
