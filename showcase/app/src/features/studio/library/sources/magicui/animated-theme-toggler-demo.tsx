import { useContext } from 'react';
import { AnimatedThemeToggler } from '../../vendor/magicui/animated-theme-toggler';
import { PreviewThemeContext } from '../../preview/ThemeContext';
import { useReducedMotion } from './use-reduced-motion';
export default function AnimatedThemeTogglerDemo() {
  const { theme, setTheme } = useContext(PreviewThemeContext)!;
  const reduce = useReducedMotion();
  return <div className="s03-demo" data-s03="animated-theme-toggler"><div className="s03-button-demo"><AnimatedThemeToggler theme={theme} onThemeChange={setTheme} duration={reduce ? 0 : 400} variant="circle" className="preview-button s03-theme-toggle" aria-label="切换局部主题" /><p role="status">当前预览：{theme === 'light' ? '浅色' : '深色'}</p><p>只改变此预览，不写入项目或个人主题。</p></div></div>;
}
