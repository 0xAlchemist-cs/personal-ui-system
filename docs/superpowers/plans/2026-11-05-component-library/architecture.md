# 架构：目录不依赖画布，组件不依赖业务

本文件是[实施计划](../2026-11-05-component-library.md)的接口定义。下列模块/类型是待实现设计，尚非当前运行API。用户本轮仅要求计划书。

## 1. 为什么选“轻目录＋独立预览页”

现有 GalleryPage/ComponentDetail 已承担本库36项的注册表、局部Provider和购物车事件，不应为了外来组件重写 DesignDoc。固定版本Magic UI依赖 Tailwind类及registry提供的keyframes，有些组件使用 `motion/react`、`next-themes`，还有游标、门户和远程数据。直接把所有CSS导入宿主，会让本来独立的效果耦合到整个工作台。

采用 **一个Vite服务、两个HTML入口**：原index.html运行系统；effect-preview.html运行某一外来组件。宿主详情内用同源iframe加载子入口，Tailwind reset、主题类、全屏定位和portal留在子文档。代码仍按组件懒加载。不复制Next文档站，不新增服务端、消息总线、依赖注入框架或通用插件市场。

没有采用的两条路径：
- **全部直接渲染到宿主**：首个组件接得快，但隔离数十种全局样式/游标/portal需要持续改上游；总工程量更高。
- **整站克隆/每库独立服务**：带入文档、Next路由及上游构建，启停与数据边界复杂；超出本轮需要。

iframe用于CSS/DOM生命周期隔离，不声称是任意不可信代码执行沙箱；只运行已审查、固定来源的代码。移动焦点、键盘退出和子页运行失败属于接入必须完成的体验，不因隔离而丢掉。

## 2. 数据与代码流

```text
固定上游公开目录/registry/源码/许可证
              ↓ S00只在导入边界校验
          intake.json（完整分母、状态、原因、证据）
              ↓ 已接入条目的同一元数据
          EffectEntry[] ─────→ buildComponentPrompt(entry)
              ↓                         ↓
现有图库 + 外来条目                  PromptPanel/复制
       ↓点击详情                         ↑
EffectDetail → PreviewFrame → effect-preview.html?id=source/component
                                ↓ 静态loader表
                             来源demo适配
                                ↓
                         固定上游组件/局部依赖
```

既有36项仍走 `ComponentDetail → PreviewStage → StudioPreviewProvider → ComponentDefinition.render`，只补PromptPanel。旧 `GallerySelection={componentId,variantId,props}` 不加外来ID、不改含义。

## 3. 最小文件职责

所有下列路径相对 `showcase/app/`，除另有说明外都是待新增：

```text
src/features/studio/library/
  contracts.ts              # 类型、消息协议
  intake.json               # S00公开条目盘点及实际进度，单一完整分母
  catalog.ts                # 聚合/筛选，不能导入运行组件
  prompt.ts                 # 将具体元数据转换为中文Prompt
  PromptPanel.tsx            # 可选中文本、复制及反馈
  EffectDetail.tsx           # 来源/预览/Prompt详情容器
  PreviewFrame.tsx           # 子入口加载、消息/错误/重试
  library.css                # 宿主局部前缀样式
  preview/
    main.tsx                # 第二个React根，不写用户项目库
    PreviewApp.tsx           # ID解析、局部主题、运行边界、返回键
    loaders.ts              # 静态按需导入表，不接受任意URL模块
    preview.css             # 只由子页导入Tailwind及所需registry动画
  sources/
    magicui/metadata.ts      # 导出magicuiEntries: EffectEntry[]，纯数据
    magicui/demos.tsx        # 具体演示；大依赖条目拆独立文件后懒加载
    magicui/assets/         # 获准分发的演示素材
    react-bits/             # 许可问题解决前不创建源码模块
  vendor/magicui/            # 上游代码、LICENSE、修改清单
effect-preview.html         # Vite多页入口
public/library-covers/      # 真实捕获、来源与参数清单
e2e/library.spec.ts          # 宿主旅程
e2e/library-preview.spec.ts  # 逐项真实运行/卸载
```

`demos.tsx`不能用顶层聚合import提前加载所有组件；随着批次扩展，按组件文件拆分并直接映射动态import。只建立当前组件需要的演示上下文，单用逻辑就近写，不抽象一套任意props编辑器。

需修改的旧文件只有图库/详情及CSS、Vite构建入口、必要依赖配置与锁、相关测试/说明。原36项registry、document/schema、存储、commands、项目切换状态机不为本轮改动。若实际出现必要相邻修复，先用失败定位影响，再保持原合同修复。

## 4. 数据合同

```ts
type EffectSourceId = 'magicui' | 'react-bits';
type EffectId = `${EffectSourceId}/${string}`;
type IntakeStatus = 'pending' | 'license-review' | 'integrating' | 'verified' | 'blocked';

interface SourceRef {
  repository: string;
  commit: string;
  files: string[];       // 固定版本准确路径，至少一项
  license: string;
  licenseUrl: string;
}
interface IntakeItem {
  id: EffectId;
  publicUrl: string;
  source: SourceRef;
  status: IntakeStatus;
  reason: string;        // blocked/license-review必填
  evidence: string[];    // verified必须有实际运行证据
}
interface ComponentPromptFacts {
  title: string;
  purpose: string;
  source: SourceRef;
  dependencies: { name: string; usage: string }[];
  parameters: { name: string; meaning: string; example: string }[];
  sampleUsage: string;   // 对应真实demo，不存React对象/函数
  constraints: string[];
}
interface EffectEntry extends ComponentPromptFacts {
  id: EffectId;
  category: 'text' | 'background' | 'interaction' | 'cards' | 'media' | 'navigation' | 'data';
  cover: string;
  tags: string[];
}
interface EffectFilter {
  keyword: string;
  source: EffectSourceId | 'all';
  category: EffectEntry['category'] | 'all';
}
// catalog.ts（纯数据函数）
declare function filterEffects(entries: readonly EffectEntry[], filter: EffectFilter): EffectEntry[];
// prompt.ts，同一函数也供旧36项的事实适配调用
declare function buildComponentPrompt(entry: ComponentPromptFacts): string;
```

旧组件的SourceRef指向本项目公开仓库及实际受检的来源提交，不能把上游Magic UI作者填到本库组件上。旧组件没有某个第三方依赖时不编造安装命令。无可调字段时明确“没有公开参数”，不制造三个统一假参数。

完整盘点与runtime catalog用途不同，不复制两套人工状态：intake负责分母/状态；runtime metadata只负责已接入内容。检查关联ID覆盖及loader对应，不能把状态为verified当作加载开关而导致刚接入组件无法验收。pending条目没有可点击的假demo入口。

## 5. 加载与预览协议

```ts
type PreviewMessage =
  | { type: 'library-preview-ready'; id: EffectId }
  | { type: 'library-preview-error'; id: string; message: string }
  | { type: 'library-preview-escape'; id: EffectId };
```

- 父页通过同源固定 `effect-preview.html` 和编码后的id传参，不传项目JSON或凭据。子页只从静态loaders中取组件；外部值在此边界验证一次。
- iframe onLoad只表示文档加载，不能当组件ready。demo挂载且首帧已绘制后发送ready；React渲染错误与实际异步运行错误报告error。ready之后有错误仍更新失败状态，不留假成功。
- 父页只接受 `event.origin === location.origin` 且 `event.source === iframe.contentWindow` 的消息，再核对ID。监听随详情卸载清除，不建立跨tab通信平台。
- 初始显示加载状态，ready后允许操作。错误显示原组件名、简洁原因、重试、关闭；重试重建这个iframe，不刷新宿主或清除筛选。
- 子页Escape通知父页关闭；保留原生Tab可离开iframe，也提供可达的“返回组件详情”控制。关闭后恢复宿主卡片焦点。详情必须有iframe `title`，不能靠截图标签代替可访问名称。
- 子文档只在打开详情时存在。关闭后卸载，不能保活所有WebGL和动画；页面不可见时的持续消耗按实际组件暂停或停用，不能只修改某个CSS变量假装停止JS循环。

## 6. 样式、素材与运行依赖

- 只在子入口导入Tailwind及上游registry动画。让编译器扫描实际vendor/demo路径，宿主AntD/成员页保持原样；不能为了外来组件重置整站。
- `@/lib/utils`等import改成局部相对路径，cn等真实共用小工具只在来源目录提供一次；不把上游别名指到宿主并引入同名冲突。
- next-themes若组件真实依赖则在子页提供局部ThemeProvider；不能因为包名含next就迁移框架。真正服务器组件另做逐项兼容判断。
- 保留上游导出合同；局部demo适配的props、固定演示数据、触发按钮和容器尺寸写在sources目录。不要让vendor引用宿主项目或cart。
- 图片/视频/字体/3D模型独立核对来源许可。能合法本地分发则存本地；必须联网的如实标明。使用本地合法素材替换装饰示例时记录差异，不将远程业务请求替换成假响应后称原行为通过。
- 动效默认尊重减少动态效果，保留合理静态/手动路径；不对所有组件强加三套旧风格。外来效果的特色是内容，本系统的导航/控件继续遵循既有设计规范。

## 7. Prompt输出合同

输出顺序：复用目标与用途 → 固定来源文件/许可证 → 必需依赖和样式前提 → 本项真实参数/用法 → 目标项目接入约束 → 可验证的效果与限制。用户不需要学习特殊命令，点击复制即可。

示例内容依据已读取的AuroraText接口，而不是通用想象：

```text
为目标页面加入 Aurora Text 渐变文字效果，优先复用所列Magic UI来源。
固定源码：magicuidesign/magicui@37ce829f18dd7d0a7219531a4249b664419933ea
文件：apps/www/registry/magicui/aurora-text.tsx；保留MIT声明。
参数：children为文字；colors为渐变色数组；speed控制动画速度。
使用示例：<AuroraText colors={['#FF0080','#7928CA','#0070F3']} speed={1}>你的标题</AuroraText>
该实现使用Tailwind类及对应动画定义，不能只复制TSX而漏掉动画样式。
先检查目标项目的React与样式环境，保留原框架和全局样式；接入样式局部化。
验证文字可读、移动端不裁切，减少动态效果时提供静态呈现。
```

真正UI输出应包含可点击的完整固定版本源码/许可URL和本次实际兼容记录。尚未验证的目标环境不写“开箱即用”；Prompt不包含绕过许可、安装任意latest、覆盖全局CSS或自动购买服务的指令。

## 8. 验收与后续扩展

目录测试负责筛选/ID/覆盖，Prompt测试负责来源与参数事实；浏览器逐项负责真实运行、动效或交互、错误与卸载。机器覆盖与人工看图分开留证。旧36项保存/历史检查只覆盖受影响路径，不重建旧矩阵。

未来工作台消费的是组件元数据和新的画布适配，不直接读vendor组件的内部状态；本轮不预建画布接口。只有实际进入下一阶段才处理组件设计属性、运行态与保存的映射。
