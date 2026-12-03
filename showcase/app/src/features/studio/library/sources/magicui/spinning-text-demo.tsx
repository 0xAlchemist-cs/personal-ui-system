import { SpinningText } from '../../vendor/magicui/spinning-text';
import { useReducedMotion } from './use-reduced-motion';
export default function SpinningTextDemo() {
  const reduce = useReducedMotion();
  return <section data-effect="spinning-text" className="relative flex size-80 items-center justify-center"><SpinningText className="absolute inset-0 text-xl" radius={7} duration={12} {...(reduce ? { transition: { repeat: 0, duration: 0 }, variants: { container: { visible: { rotate: 0 } } } } : {})}>DESIGN • BUILD • SHARE •</SpinningText><span className="text-3xl font-bold">STUDIO</span></section>;
}
