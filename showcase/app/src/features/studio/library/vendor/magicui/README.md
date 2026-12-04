# Magic UI 固定源码快照（S01）

来源：`magicuidesign/magicui@37ce829f18dd7d0a7219531a4249b664419933ea`，MIT，完整声明见 [LICENSE.md](LICENSE.md)。

| 本地文件 | 上游路径 | 本地修改 |
| --- | --- | --- |
| aurora-text.tsx | apps/www/registry/magicui/aurora-text.tsx | 无实现改动；文字/颜色/speed 由独立 demo 提供 |
| magic-card.tsx | apps/www/registry/magicui/magic-card.tsx | cn 改局部路径；兼容局部 ThemeProvider 的 forcedTheme；移除纯客户端 Vite 中不需要的 SSR mounted 标记/effect；保留指针、motion 与卸载逻辑及公开 props |
| confetti.tsx | apps/www/registry/magicui/confetti.tsx | Button 改局部路径；原 console.error 后吞掉异常的 try/catch 改为让 Promise 拒绝传播到预览错误边界；粒子实现、fire API 和 reset 卸载保留 |
| button.tsx | apps/www/components/ui/button.tsx | cn 改局部路径；仅导出此闭包消费的 Button，buttonVariants 留作内部常量以通过 Fast Refresh 规则；没有初始化 shadcn 框架 |
| utils.ts | apps/www/lib/utils.ts 的 cn 导出 | 只保留 clsx/tailwind-merge；不引入 Next metadata/process/站点工具 |

原始三个源码、三个 demo 和 Button 片段位于 `docs/records/component-library/evidence/s01/upstream-*`，实际差异见同目录 vendor-diff.txt。Aurora registry 的五个 keyframe 步骤与 animate-aurora 变量位于独立 `preview/preview.css`，仅由第二 HTML 入口加载。

三个独立 demo 位于 `sources/magicui/`：不让 vendor 引用购物车/项目/存储。Magic Card 用语义化本地输入与 Button 替换上游账号登录文案，不连接账户；Confetti 改成可键盘触发的 manualstart 示例，useWorker=false、disableForReducedMotion=true。已预期的 fire 操作拒绝由 demo 就地显示错误并在 finally 复位 busy，重试复用同一 canvas；未知的全局异步错误仍走预览 fatal error 协议。没有使用外部图片/字体/视频。

这是当前三个预览示例的适配记录；不是对所有 MagicCard 模式、ConfettiButton 变体或任意目标框架的完整验收。S02 应复用本来源与独立 demo，不重写效果算法。

## S03 B1a：16项 React/CSS 闭包

新增 grid-pattern、hexagon-pattern、striped-pattern、interactive-grid-pattern、noise-texture、neon-gradient-card、meteors、ripple、shimmer-button、pulsating-button、ripple-button、animated-gradient-text、animated-shiny-text、shine-border、rainbow-button、kinetic-text，均来自同一固定 MIT 版本。

逐文件来源与修改见 `docs/records/component-library/evidence/s03/b1a-vendor-changes.json`；原文位于同目录 upstream/apps/www/registry/magicui。公共 cn 继续复用，不新增依赖包。除相对 import 外，Hexagon 固定六顶点读取补 TS 非空断言；Rainbow 未消费变体常量留内部；Meteors 在首帧读取视口并更新随机位置，卸载取消该帧以通过 effect 检查。没有重写效果算法。

各独立 demo、准确实参和中文 Prompt 来自 sources/magicui/expansion-facts.json，实际渲染文件为每项独立的 `*-demo.tsx`。上游登录/付费演示外壳替换为局部文字、原生操作计数或几何内容；没有下载第三方图片。registry 动画保存在 expansion.css，仅子入口加载；reduce 停止这些装饰性 CSS 动画，直接指针/按钮反馈保留。

## S03 B1b：余16项 React/CSS、语法高亮与本地媒体

新增 animated-circular-progress-bar、animated-theme-toggler、avatar-circles、backlight、bento-grid、code-comparison、cool-mode、dotted-map、file-tree、glare-hover、interactive-hover-button、marquee、morphing-text、orbiting-circles、pixel-image、progressive-blur。逐文件实际差异见 `docs/records/component-library/evidence/s03/b1b-vendor-changes.json`，固定来源和 MIT 不变；FileTree 的 ScrollArea 闭包来自同版本 components/ui/scroll-area.tsx。

公共 import 改为局部路径。CoolMode 卸载立即取消 RAF 并移除粒子容器；MorphingText 的时钟移入 effect；PixelImage 在状态初始化生成有界随机延迟，首帧与颜色计时器均清理；DottedMap 移除对每次新建可变数组无效的 memo。其余数组/颜色断言和网格字面量类型只修正严格 TS。CodeComparison 保留真实 Shiki/diff/focus：异步取消防止卸载后提交，失败交给预览协议；forcedTheme 优先；修复上游 w-screen 与 grid 内在宽度导致的 iframe 溢出，长行仅局部滚动。没有用静态高亮替代 Shiki。

demo 与源码解耦，准确 API/实参见 expansion-b1b-facts.json。主题切换只改 iframe 局部主题，不写存储；JS 动效在 reduce 路径停止自动循环并保留可操作反馈。头像、景观与视频为本项目原创，来源见 assets/SOURCES.md；视频真实解码，未下载上游第三方媒体。实际新增包、版本、peer 与许可证记录见 b1b-dependencies.json；svg-dotted-map 采用其安装包实际 MIT LICENSE，未仅凭缺失 manifest 字段判断许可。registry 动画与必要 accordion keyframes 仅在子页 CSS 加载。

## S03 B2a：10项 motion/text 闭包

新增 word-rotate、number-ticker、blur-fade、shiny-button、typing-animation、hyper-text、line-shadow-text、text-3d-flip、spinning-text、comic-text，固定 MIT 来源不变，不新增包。逐文件修改见 b2a-vendor-changes.json。TypingAnimation 文本变化重置放到可取消首帧；HyperText 清理 IntersectionObserver 后的延迟并补严格数组断言；Text3DFlip 补有界索引断言、tabIndex/聚焦触发；ComicText 根据 motion 的 reduced-motion 禁止入场动画；NumberTicker 的初始文本采用与动态文本相同的 Intl 格式，修复 reduce 起点等于终点时不更新格式的问题。原动效算法保留。

reduce 在独立 demo 中使用上游可调参数停止无限动画；轮词/输入/字符解码/3D翻转提供完整静态文字而不创建其循环。BlurFade 使用已有原创SVG，不复制上游随机照片；ComicText 不下载 Bangers，保留本机字体回退并如实提示。准确实参/示例见 expansion-b2a-facts.json，registry 的 blink-cursor 与 line-shadow keyframes 只在 expansion-b2a.css 加载。

## S03 B2b：10项背景、指针与布局动效

新增 scroll-progress、dot-pattern、border-beam、light-rays、warp-background、pointer、lens、smooth-cursor、animated-list、animated-grid-pattern；无新增包和第三方媒体，Lens复用原创SVG。逐文件修改见 b2b-vendor-changes.json。Warp单条光束随机外观在状态初始化固定；DotPattern改在首帧/resize事件生成真实几何与随机时长，清理首帧与监听；LightRays和AnimatedGridPattern同步effect更新移到可取消首帧。SmoothCursor时钟在effect初始化，卸载恢复原body cursor；Pointer同样恢复父层原cursor而非强制清空。

AnimatedGridPattern使用真实reduced-motion关闭重复与完成换位，保留固定方块；其他demo通过原props关闭光束/发光循环，或reduce保留静态完整列表、原生指针。ScrollProgress直接反映真实iframe文档滚动，reduce仍保留操作反馈。Lens支持键盘按钮固定镜片。准确参数与实际demo见 expansion-b2b-facts.json；没有为本批引入空CSS或通用插件平台。元数据还纠正BlurFade无cn依赖的事实，不修改其运行行为。

## S03 B2c：余10项motion与标注/视频闭包

新增 hero-video-dialog、dock、animated-beam、highlighter、terminal、sparkles-text、text-animate、text-reveal、dia-text-reveal、scroll-based-velocity。只新增rough-notation0.5.1（MIT，无peer要求），其余复用已锁闭包；HeroVideoDialog使用原创本地缩略图/WebM，不下载上游YouTube或远程站点封面。

逐文件实际差异见b2c-vendor-changes.json。Terminal序列状态启动放可取消首帧/零延迟timer；Sparkles初始化首帧可取消，count=0时不创建interval。Dia的opts/play ref更新移入effect，宽度测量首帧可取消；startOnView=false时不因无关isInView变化清理并跳过已开始动画。demo明确传textColor使用本地变量，避免上游--foreground缺失令最终文字透明。TextReveal保留同一逐词clamp公式，改函数式useTransform走JS映射，修复锁定Motion原生滚动插值令前词再次变淡；真实滚动复测。ScrollVelocity demo加min-w-0/overflow-hidden切断CSS grid最小内容宽度与副本数的反馈膨胀，不改滚动算法。

Dock与ScrollVelocity的非组件公开导出dockVariants/wrap原样拆入小文件，.ts入口分别重导出原组件、类型和工具；-impl.tsx只导出组件以满足Fast Refresh规则，没有删掉公开导出合同。HeroVideoDialog增加关闭按钮名称、关闭聚焦复位、reduce过渡，以及同源媒体文档Escape转发到预览键盘协议；外部媒体仍受原服务CSP/权限约束。Highlighter保持真实rough-notation/ResizeObserver清理，未用仿制SVG替换。

本地Terminal文字明确只是演示，不运行shell/install。reduce静态完整输出、停止星芒interval与滚动文字RAF；Highlighter0毫秒保留最终笔触。准确参数与demo见expansion-b2c-facts.json。没有为本批新增业务Provider、后端或通用插件框架。

## S03 B3a：4项真实设备外观与视频文字

Android、Safari、Iphone、VideoText来自同一固定MIT版本。前三项SVG/HTML设备外观源码保持，VideoText仅cn改局部路径；逐文件diff见b3a-vendor-changes.json。使用既有原创景观SVG和640×360 WebM，不下载第三方屏幕或海洋视频。设备例子为真实加载图片的静态外观，不声称系统模拟或GPU渲染。

demo只做容器尺寸与实参适配：Android保留433/882原viewBox，CSS高度430；iPhone最大宽210；Safari最大宽672并只显示studio.local地址文字。VideoText在深色局部底上显示真实视频遮罩以保持文字对比度，normal静音循环，reduce默认暂停但真实解码，用户可手动播放/暂停。浏览器实证不可见卸载后视频原生paused=true且节点断开；不新增播放器框架。准确props/限制见expansion-b3a-facts.json。

## S03 B3b：3项真实Canvas2D与Globe WebGL

新增FlickeringGrid、GlyphMatrix、Particles、Globe，固定来源及MIT不变。前三项增加默认false的可选paused，reduce仍画真实静态像素、不创建循环；保留原普通调用。Glyph补严格有界索引；Particles的最新回调注册移入layout effect，并修复resize初始化后再次添加粒子造成quantity翻倍，reduce直接目标alpha。不是用截图替代Canvas。

Globe新增固定cobe0.6.4/phenomenon1.6.0闭包。真实诊断发现三个问题并修复：mapBaseBrightness缺省传到shader为NaN导致黑球，Globe补0；暂停后内置地图异步上传不重画，COBE局部MIT快照在真实纹理就绪回调只补一帧；phenomenon.destroy留下匿名resize监听，局部MIT快照保留并移除同一回调。Vite只对两个精确模块名alias到快照，不改node_modules或关闭检查。各快照README/LICENSE和原始发布字节位于vendor及evidence/s03。Globe卸载destroy后释放自身WebGL上下文。

实际软件WebGL上下文为ANGLE/SwiftShader，绘制RGB、纹理就绪、自转/拖动、reduce停止循环和卸载context-lost均有证据；不声称已测实体GPU。逐文件差异见b3b-vendor-changes.json，专属Prompt已写清目标接入必须保留局部依赖补丁及alias，不让用户只复制Globe TSX后重现黑球/泄漏。

## S03 B3c：最后4项Canvas/WebGL

RetroGrid保留原WebGL1 shader、LOD、观察器、context恢复和原生reduce；只改cn路径及严格像素索引类型。DitherField保留双通道WebGL2/Bayer、指针和原生reduce，将最新props写ref移入effect，fallback更新放可取消首帧，收紧三色ramp及二维tuple类型。demo使用局部浅底文字面板解决waves背景上的真实对比度问题。

IconCloud复用既有Button及24个本地原创SVG实例，不请求第三方图标；首帧初始化可取消，图片加载回调在卸载时释放，原生解码失败进入预览error协议；assetsReady只在真实图片全部解码后设置。canvas按容器缩放，指针坐标换算回原400像素空间，暂停及用户主动播放保持可用。Floating3DParticles保留原投影/重生算法，颜色ref移入effect；修正暂停或reduce仍不断请求RAF的问题：静态脏帧只画一次，重新可见或用户状态变化才调度。四项未新增包。

逐文件实际diff见b3c-vendor-changes.json。真实软件WebGL绘制、原生context loss/恢复、reduce停止循环、资源清理及图片解码失败重试均有证据；不是实体GPU兼容承诺。正式封面分别捕获Retro角度45、Dither waves、Floating反向drift=-0.8、Icon拖动后暂停，均为真实运行姿态，非默认状态拼图。
