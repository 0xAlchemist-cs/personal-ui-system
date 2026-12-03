# S02 执行Prompt｜图库、真实预览与专属中文提示词

---

你负责把S01可运行的外来组件接到用户真正能用的图库路径，并为新组件与原36项提供专属vibe coding提示词。不扩建工作台、不改画布/项目模型。

## 先读与依赖

AGENTS、前端总控、antd Skill、当前diff；[主计划](../../2026-11-05-component-library.md)全局约束和S02、[架构](../architecture.md)、[设计](../../../specs/2026-11-05-component-library-design.md)。读完整GalleryPage、ComponentDetail、PreviewStage、相邻CSS以及StudioApp/StudioSelectionWorkbench调用。

消费S00的intake与S01的EffectId/静态loaders/PreviewMessage及真实候选SHA。S01未就绪时不造假loader或截图占位冒称运行。

## 唯一写区

`library/catalog.ts`、`prompt.ts`、`PromptPanel.tsx`、`EffectDetail.tsx`、`PreviewFrame.tsx`、`library.css`及对应测试；既有 `gallery/GalleryPage.tsx`、`ComponentDetail.tsx`及相关CSS；`e2e/library.spec.ts`、本阶段证据。其他写区需和集成owner协调。旧路由类型、保存、Schema和旧注册表不改。

## 必须实现

1. 元数据、搜索/来源/类别筛选和专属Prompt同源。先写交集筛选、同名跨来源、Prompt引用准确commit/文件/参数的失败测试。
2. 聚合新组件与旧36项，不改GalleryPage({onAdd,coverBase?})和GallerySelection原合同。原“基础控件/功能区”和场景筛选保留；新效果分类不冒充旧level。显示数量由数据算，不硬编码“36/36”覆盖全库。
3. 卡片是真实本地捕获封面；打开详情才加载对应demo。桌面左预览右Prompt，手机上下排列；名称、用途、来源许可、参数与复制动作可读可达。
4. 新组件不展示假的加入购物车/画布按钮；原36项继续可加入购物车/收藏、切预设和设计属性。旧项Prompt根据真实CATALOG字段适配，无参数就如实写无参数。
5. 每项Prompt含准确源码/许可/依赖、真实示例值、可调参数、目标框架适配条件和限制。禁止只替换名称的空模板；不要让用户安装latest或迁移框架。
6. 复制反馈真实；拒绝后留可选择文本手动复制。预览ready/error核对消息来源，失败可重试；Escape从iframe退出并关闭详情，关闭后返回卡片焦点，筛选保留。
7. 执行新组件首页→真实预览→复制→关闭→旧组件加入购物车；在测试隔离profile验证已有项目会话浏览图库后history不丢，不能读写个人浏览器项目。
8. 相关Vitest/typecheck/lint/build与生产新旅程通过；实际查看375/768/1440和200%截图、键盘、复制拒绝、加载失败和恢复。不要重跑全部旧11项或M00～M08矩阵凑数。

## 交付与停止点

提供完整SHA、实际候选URL和源码/dist来源、当前已可用ID、旧36项Prompt覆盖、截图和关键行为结果。提交本任务范围，不push/PR/main/桌面切换，不碰其他owner源码和原未提交产物。S03按该合同扩展，不另起第二个图库。
