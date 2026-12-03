import { GlareHover } from '../../vendor/magicui/glare-hover';
export default function GlareHoverDemo() {
  return <div className="s03-demo" data-s03="glare-hover"><GlareHover width="min(340px,90%)" height="260px" background="#171719" color="#a78bfa" opacity={0.7} duration={650} angle={-45} size={250} className="rounded-2xl"><div className="p-8 text-white"><p className="text-sm">MOVE THE LIGHT</p><h2 className="mt-4 text-4xl">一束光，<br />回应你的靠近。</h2></div></GlareHover></div>;
}
