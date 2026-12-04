# M06 核心接口｜真实截图接入

状态：接口检查点 `62cb30e` 已交付，核心实现和 focused 证据见 [核心报告](ui-studio-v1-review.md)。M04/M05 前端暂停，M06 整体未验收；真实 capture 和 ExportDialog 仍由 ZCode 完成。

## 先冻结，再渲染和下载

协调者已批准显式工厂绑定：`createExporter({capture, devices?})` 返回两参 `exportBundle(project,scope):Promise<Blob>`。当前没有旧实现/调用；不提供模块级隐式注册或默认截图。`buildPrompt(project,scope='final')` 保持纯文本入口，缺少实际 purpose 时拒绝。

```ts
import { createExporter, packageExport } from '../../features/studio/export/bundle';
import { prepareExport } from '../../features/studio/export/snapshot';
import { promptFromSnapshot } from '../../features/studio/export/build-prompt';

// capture 是前端真正实现的函数；此处不提供虚构实现。
const exporter = createExporter({ capture, devices: ['desktop', 'mobile'] });
const blob = await exporter.exportBundle(project, 'final');

// 导出面板需要预先显示版本和最终下载文件名时，用同一事务：
const snapshot = prepareExport(project, 'all', ['desktop', 'tablet', 'mobile']);
const text = promptFromSnapshot(snapshot);
const captures = [];
for (const request of snapshot.requests) captures.push(await capture(request));
const zip = packageExport(snapshot, captures);
// 下载名称 snapshot.filename；失败保留 text 供手动复制，不能下载不完整 ZIP。
```

`snapshot.ts` 提供 `CaptureRequest`、`CaptureResult`、`Capture`、`ExportSnapshot`。请求引用深冻结 doc/page，并携带 exportId、variantId、docId、revision、pageId、device、viewportWidth、目标 path；不得读取实时编辑器文档替换它。默认包含全部页 desktop 1440，额外设备 tablet 768/mobile 375；不接受“只截当前页”。

capture 返回同一身份字段、PNG Uint8Array、实际 width/height、非空 frame（真实静态帧说明）。前端负责实际完整页面、preview 模式、字体/图片就绪、动画稳定、去编辑边框/工具条、PNG 可解码、CSS px/像素比例一致。本接口采用 DPR=1，PNG 宽等于 viewportWidth，高为实际完整页面高。Skeleton 若本来就是设计的初始态，说明该帧；意外未加载/错误骨架应失败。不要用占位 PNG 接主入口。

`packageExport` 是捕获结果接入边界：核对每一请求身份/修订/设备/PNG 头及尺寸；缺失、重复、额外或错误结果整体失败。工厂逐页捕获，异常附具体页/device/revision；所有结果齐备才生成 ZIP。失败后可重试同一快照，或明确创建新事务；不要把两次 exportId 的图片混用。

## 文本和数据的语义

final 必须有工作稿；all 必须三候选且不能把自由稿充作三套。只用匹配 sourceVariantId 的工作稿替换对应候选；来源过期则三原稿保留，并提示 final 可单独导出。每份 doc 独立记录 id/revision，不共享一个版本号。

`project.json` 保存整份冻结的 schema1.0 项目，以便后续导入；manifest.documents 指定本包实际导出的 docId/revision/variantId/edited，final 指向 workingDoc，all 按匹配规则选择 workingDoc 或 candidate.doc。不要把 project.json 中保留的其他候选误当作本次有截图的文档。

包包含 prompt.md/project.json/components.json/interactions.md/manifest.json/previews/*.png；名称用 ID 和页面索引，不用标题，重复页名不覆盖。来源仅记录仓库相对文件和公开上游地址，不序列化注册表函数、DOM、适配器或供应方对象。用途空白须先回写 project.purpose；targetStack=null 明确先检查目标项目并沿用既有栈。

## 前端继续条件

ZCode 恢复后接真实 capture、ExportDialog、剪贴板/手动复制、下载和错误重试，再以真实冻结文档核验文本/JSON/截图一致及三设备/全部页/加载失败旅程。核心 fixture PNG 只证明打包事务，不代替真实页面验收；不把导出称为生产网站或 UI Brief 校验通过。
