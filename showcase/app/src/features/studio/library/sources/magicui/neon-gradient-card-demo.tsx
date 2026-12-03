import { NeonGradientCard } from "../../vendor/magicui/neon-gradient-card";

export default function NeonGradientCardDemo() {

  return <div className="s03-demo" data-s03="neon-gradient-card"><div style={{width:'min(340px,90%)',height:280}}><NeonGradientCard borderSize={2} borderRadius={20} neonColors={{firstColor:'#ff00aa',secondColor:'#00FFF1'}}><h2 className="text-4xl font-semibold">霓虹中的<br />下一个想法。</h2><p className="mt-6">两种颜色，一段流动的边界。</p></NeonGradientCard></div></div>;
}
