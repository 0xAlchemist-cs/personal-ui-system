import { DottedMap } from '../../vendor/magicui/dotted-map';
import { useReducedMotion } from './use-reduced-motion';
const markers = [{ lat: 31.2304, lng: 121.4737, size: 1.4 }, { lat: 51.5072, lng: -0.1276, size: 1.4 }];
export default function DottedMapDemo() {
  const reduce = useReducedMotion();
  return <div className="s03-demo" data-s03="dotted-map"><figure className="s03-map"><DottedMap width={150} height={75} mapSamples={3000} markers={markers} markerColor="#f97316" dotColor="#8b5cf6" dotRadius={0.25} pulse={!reduce} /><figcaption>上海与伦敦 · 本地几何数据，不请求定位或远程国旗。</figcaption></figure></div>;
}
