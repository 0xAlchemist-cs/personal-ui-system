import { SparklesText } from '../../vendor/magicui/sparkles-text';
import { useReducedMotion } from './use-reduced-motion';
export default function SparklesTextDemo() {
 const reduce=useReducedMotion();
 return <section data-effect="sparkles-text" className="text-center"><SparklesText sparklesCount={reduce?0:12} colors={{first:'#8b5cf6',second:'#ec4899'}}>Make it shine</SparklesText><p className="mt-8">{reduce?'减少动态效果：保留完整标题':'真实SVG星芒随机生成与更新'}</p></section>;
}
