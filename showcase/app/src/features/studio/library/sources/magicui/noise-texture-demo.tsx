import { NoiseTexture } from "../../vendor/magicui/noise-texture";

export default function NoiseTextureDemo() {

  return <div className="s03-demo" data-s03="noise-texture"><div className="s03-pattern bg-linear-to-br from-violet-100 to-orange-100"><NoiseTexture frequency={0.4} octaves={6} slope={0.2} noiseOpacity={0.7} /><h2>触得到的细节。</h2></div></div>;
}
