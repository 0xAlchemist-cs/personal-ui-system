import { useTheme } from 'next-themes';
import { LineShadowText } from '../../vendor/magicui/line-shadow-text';
export default function LineShadowTextDemo() {
  const { forcedTheme, resolvedTheme } = useTheme();
  return <section data-effect="line-shadow-text" className="text-center text-6xl font-semibold"><span>Ship </span><LineShadowText className="italic" shadowColor={(forcedTheme ?? resolvedTheme) === 'dark' ? '#f4f4f5' : '#18181b'}>Faster</LineShadowText></section>;
}
