import { Android } from '../../vendor/magicui/android';
import image from './assets/studio-landscape.svg';
export default function AndroidDemo() {
 return <section data-effect="android" className="text-center"><Android src={image} className="mx-auto h-[430px] w-auto" aria-label="Android外观与原创本地屏幕"/><p className="mt-4 text-sm">真实SVG设备框 · 本地原创屏幕</p></section>;
}
