import { ScrollProgress } from '../../vendor/magicui/scroll-progress';
export default function ScrollProgressDemo() {
  return <section data-effect="scroll-progress" className="w-full self-start"><ScrollProgress className="h-1" /><div className="mx-auto max-w-lg space-y-12 py-10">{['向下阅读','看见进度','继续探索','抵达终点'].map((text,i) => <article key={text} className="flex h-96 flex-col justify-center rounded-2xl border p-8"><p className="text-sm">本地阅读示例 · 0{i+1}</p><h2 className="mt-4 text-4xl font-semibold">{text}</h2><p className="mt-6">滚动的是预览子文档，不是宿主图库；顶部进度跟随真实滚动。</p></article>)}</div></section>;
}
