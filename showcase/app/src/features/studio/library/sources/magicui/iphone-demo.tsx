import { Iphone } from '../../vendor/magicui/iphone';
import image from './assets/studio-landscape.svg';
export default function IphoneDemo() {
 return <section data-effect="iphone" className="text-center"><Iphone src={image} className="mx-auto max-w-[210px]" aria-label="iPhone外观与原创本地屏幕"/><p className="mt-4 text-sm">真实SVG设备框 · 本地原创屏幕</p></section>;
}
