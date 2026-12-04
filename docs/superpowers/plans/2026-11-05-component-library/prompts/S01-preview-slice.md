# S01 执行Prompt｜三项真实预览纵向闭环

---

你负责S01：用固定Magic UI的 Aurora Text、Magic Card、Confetti 证明真实组件和预览隔离，不以三个代表项替代全量目标。本任务包含所需源码、demo、最小依赖、Vite多页入口、运行错误和卸载验证。

## 必读与输入

先读AGENTS/前端总控/当前diff；涉及AntD先读项目antd Skill。读[主计划](../../2026-11-05-component-library.md)全局约束和S01、[架构](../architecture.md)、[设计](../../../specs/2026-11-05-component-library-design.md)。输入为S00实际交付的 `library/intake.json`、来源记录和完整SHA；若S00没交准确闭包，先补齐这三个组件的必要信息，不猜依赖。

Magic UI固定 `37ce829f18dd7d0a7219531a4249b664419933ea`，保留MIT。React Bits禁止在许可解决前搬代码。

## 写区与所有权

`showcase/app/effect-preview.html`、`src/features/studio/library/contracts.ts`、`preview/`、`sources/magicui/`、`vendor/magicui/`、预览测试和本阶段证据。Vite配置、package.json/锁文件由本任务集成owner统一修改；有其他owner时先协调写权。不要改旧Schema、commands、存储或主宿主导航。

## 执行

1. 读上游三个组件、registry动画及demo；先写未知ID/真实ready/运行错误的失败测试。依赖只取实际闭包，固定版本并检查peer；不复制上游Next站点或整个package.json。
2. 按主计划配置一个Vite服务的两HTML入口。Tailwind只从子页加载；记录registry自定义动画，检查主题/portal/cursor副作用留在iframe。
3. 逐组件复制获准源码、许可及修改记录；为准确props写demo。Aurora Text显示实际动画，Magic Card实际悬停变化，Confetti按钮实际调用上游能力。不要用自写相似效果替代。
4. 建静态懒加载表。query id边界校验一次，未知ID显示错误；不拼接任意动态模块路径。执行架构PreviewMessage协议，真实挂载后ready，渲染或异步运行失败报error，Escape通知宿主，关闭卸载。
5. 使用独立空闲端口启动候选；不碰D目录main/5173或其他既有服务。明确dev或dist来源。
6. 运行相关Vitest、typecheck、lint、build；生产入口逐项运行，观察动画/交互与reduce状态、错误、重新打开及卸载。实际看截图，保留首次失败与修复关系。检查旧成员页没有Tailwind/reset污染，首页封面没有预载这批组件。

## 交付

交付产品完整SHA、实际URL/端口/产物来源、三个组件的ID/依赖/修改说明、接口与ready/error/escape证据、限制和失败。S02直接消费静态loaders与协议，不需要另询问接口。

不得push/PR/main/桌面切换，不删除worktree或旧测试产物，不宣称全量完成。遇到新增后端/付费/权限问题停在对应动作前，继续其他组件。
