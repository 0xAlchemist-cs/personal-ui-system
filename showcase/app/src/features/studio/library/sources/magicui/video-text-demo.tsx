import { useRef, useState } from 'react';
import { VideoText } from '../../vendor/magicui/video-text';
import { useReducedMotion } from './use-reduced-motion';
import video from './assets/studio-light-loop.webm';
export default function VideoTextDemo() {
 const reduce=useReducedMotion(),ref=useRef<HTMLElement>(null),[playing,setPlaying]=useState(!reduce);
 return <section ref={ref} data-effect="video-text" className="w-full max-w-3xl rounded-2xl bg-slate-950 p-8 text-center text-white"><div className="h-64"><VideoText src={video} fontSize={9} autoPlay={!reduce} muted loop preload="auto">STUDIO</VideoText></div><button className="rounded-lg border px-5 py-3" onClick={async()=>{const v=ref.current!.querySelector('video')!;if(v.paused){await v.play();setPlaying(true);}else{v.pause();setPlaying(false);}}}>{playing?'暂停本地视频':'播放本地视频'}</button><p className="mt-5 text-sm">真实原创WebM文字遮罩 · {reduce?'默认暂停，允许手动播放':'静音循环'}</p></section>;
}
