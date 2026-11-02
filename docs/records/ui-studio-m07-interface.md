# M07 核心接口：本机保存与恢复

## 保存完整提交后的项目

路径：`showcase/app/src/features/studio/storage/`。每个打开项目创建一个保存器；只传 M05 完整提交后的项目，不传 pointermove、预览输入或拖动中间态。

```ts
import { createProjectSaver } from './storage/autosave';
import { openProject, prepareProjectImport, confirmProjectImport } from './storage/projects';

const session = await openProject(projectId);
if (session) {
  // UI 恢复 metadata.alternatives；requiresReconfirmation 时要求 M03 重新确认。
  // 不能只读 project.planConfirmed 作为跨会话确认依据。
  const saver = createProjectSaver(state => console.log(state));
  saver.schedule(session.project, session.metadata ?? undefined);
  await saver.flush(); // 关闭/切换前等待；失败不要丢当前内存稿。
  console.log(saver.getJson()); // 写库失败仍可备份。
}

// M03 onConfirm(event) 后：
// saver.schedule(event.project, {
//   alternatives: event.alternatives, confirmedInputKey: event.inputKey,
// });

const prepared = prepareProjectImport(fileText); // 不写库；先呈现 summary。
// UI 确认后才执行，成功后才替换当前项目：
const imported = await confirmProjectImport(prepared);
```

`createProjectSaver(onState?,write?)`：schedule 深复制输入，停顿800ms保存；flush 立即写待保存稿并返回 Promise，retry 重试保留稿，getState/getProject/getJson 读取恢复材料；dispose 只取消定时器。状态回调：`unsaved/pending`→`saving`→`saved/savedAt` 或 `unsaved/error`。新编辑立即清除旧成功提示；旧写不能把较新待保存稿标为成功。关闭提示/flush/取消关闭由 UI 负责。

## 项目和文件

`projects.ts` 导出：
- saveProject(project,metadata?) / loadProject(id)：保持原入口，单参保存保留已有 sidecar；load 返回原项目或 null。
- loadProjectSession(id) / openProject(id)：返回 `{project,metadata,requiresReconfirmation,confirmationIssue}` 或 null；open 另记录 lastOpenProject。
- listProjects() 返回 `{id,title}[]`；newProject(title)、renameProject(id,title)、duplicateProject(id,title?)、deleteProject(id)。删除前由 UI 列名确认。
- serializeProject(project)：完整纯 schema1.0 JSON，独立于存储是否可用。
- prepareProjectImport(json)：唯一 parseProject 边界，返回 `{project,summary:{title,pageCount,cartCount,sourceVersion}}`，不写库；confirmProjectImport(prepared) 确认后新建并返回 session。
- 复制/导入创建新 project.id，不改内部 node/cart/candidate/doc/sourceVariantId 与来源关系；用 add 防止覆盖同 ID 记录。

## alternatives 恢复

协调者批准兼容方案：数据库 personal-ui-studio-v1，version1；projects keyPath=id，存完整项目字段加可选 `storageMetadata:{alternatives:Record<string,string[]>,confirmedInputKey:string|null}`。不改 StudioProject schema1.0。外部记录剥离 sidecar 后 parseProject 一次；同边界检查 sidecar 形状、导航归属与 groupingInput 确认 key。

有效 sidecar 恢复备选及最近确认；失配/损坏 metadata=null，要求重确认，不启用旧备选。无 sidecar 旧项目/导入若原 planConfirmed=true 且按空 alternatives 的既有确认规则完全有效，保持可用；未确认或双导航冲突则重确认。复制保留有效 sidecar；原会话需重确认时，复制稿 planConfirmed=false 保留该要求，不修改原记录或内部节点关系。JSON 备份不含 sidecar，不把两个导航恢复成同时启用。

## 收藏

`preferences.ts`：loadPreferences() 返回 `{favorites:[{componentId,variantId}],lastOpenProject}`；setFavorite(favorite,selected) 去重/取消，setLastOpenProject(id|null) 独立更新。resolveFavorites(favorites,COMPONENTS) 添加 available 标记，失效收藏保留给 UI 删除，不改购物车。

## ZCode 恢复后负责

项目库、收藏按钮、保存状态条、导入摘要/确认、删除确认、失败呈现及 M03 会话元数据恢复。关闭/重开真实产品旅程、失败时仍能复制提示词与备份 JSON，均待产品 UI 验收。浏览器清数据会删除本机项目，JSON 是独立备份；不上传云端或 Git。
