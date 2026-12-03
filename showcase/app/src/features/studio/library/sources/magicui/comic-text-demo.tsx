import { ComicText } from '../../vendor/magicui/comic-text';
export default function ComicTextDemo() {
  return <section data-effect="comic-text" className="text-center"><ComicText fontSize={5}>BOOM!</ComicText><p className="mt-8 text-sm">本机字体回退；没有下载第三方字体</p></section>;
}
