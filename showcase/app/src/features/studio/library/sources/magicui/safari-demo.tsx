import { Safari } from '../../vendor/magicui/safari';
import image from './assets/studio-landscape.svg';
export default function SafariDemo() {
 return <section data-effect="safari" className="w-full max-w-2xl text-center"><Safari imageSrc={image} url="studio.local" mode="default" aria-label="Safari外观与原创本地屏幕"/><p className="mt-6 text-sm">studio.local仅展示地址文字，不发起请求</p></section>;
}
