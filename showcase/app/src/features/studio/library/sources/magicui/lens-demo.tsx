import { useState } from 'react';
import { Lens } from '../../vendor/magicui/lens';
import { useReducedMotion } from './use-reduced-motion';
import landscape from './assets/studio-landscape.svg';
export default function LensDemo() {
  const reduce=useReducedMotion(),[pinned,setPinned]=useState(false);
  return <section data-effect="lens" className="w-full max-w-xl text-center"><Lens zoomFactor={2} lensSize={150} isStatic={reduce||pinned} position={{x:280,y:160}} duration={reduce?0:0.15} ariaLabel="本地景观放大镜"><img className="w-full" src={landscape} alt="原创几何山景，悬停放大"/></Lens><button className="mt-6 rounded-lg border px-5 py-3" onClick={()=>setPinned(v=>!v)}>{pinned?'取消固定放大':'固定中央放大'}</button><p className="mt-4 text-sm">{reduce?'减少动态效果：固定中央镜片':'悬停跟随指针；按钮可键盘固定镜片'}</p></section>;
}
