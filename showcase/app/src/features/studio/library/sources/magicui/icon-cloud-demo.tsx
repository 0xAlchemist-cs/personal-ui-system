import { IconCloud } from '../../vendor/magicui/icon-cloud';
import a from './assets/avatar-a.svg';
import b from './assets/avatar-b.svg';
import c from './assets/avatar-c.svg';
const images=Array.from({length:24},(_,i)=>[a,b,c][i%3]!);
export default function IconCloudDemo() {
 return <section data-effect="icon-cloud" className="w-full max-w-md text-center"><IconCloud images={images} showControl/><p className="mt-4 text-sm">24张本地原创图标 · 真实Canvas球面投影</p></section>;
}
