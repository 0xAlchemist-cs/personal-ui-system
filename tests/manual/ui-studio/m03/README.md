# M03：从图库选择，到确认页面

## 打开实际页面

保留既有 6012 服务；M03 使用独立 6013 Storybook。

- [完整选型旅程](http://127.0.0.1:6013/?path=/story/studio-cart--journey)：空车 → 图库 → 真实预览 → 加入 → 分组。
- [四类页面与共享页头](http://127.0.0.1:6013/?path=/story/studio-cart--semantic-groups)：Hero、ArticleList、DataTable、LoginForm、Button、SiteHeader。
- [导航冲突](http://127.0.0.1:6013/?path=/story/studio-cart--navigation-conflict)：两个主导航同页。
- [既有工作稿](http://127.0.0.1:6013/?path=/story/studio-cart--existing-draft)：revision 7 的既有快照，用于检查输入变化后保留稿件。
- [单项购物车](http://127.0.0.1:6013/?path=/story/studio-cart--cart-panel)：已选 Switch 实例。

服务需要重新启动时，在 `showcase/app` 运行：

```powershell
node node_modules/storybook/dist/bin/dispatcher.js dev -p 6013 --host 127.0.0.1 --no-open
```

## 复核关键操作

1. 完整旅程中搜索 Hero，用键盘打开详情并加入；选型页应聚焦该实例。
2. 回图库再加同一 Hero/default：原 ID 不变。点“复制一份”：增加新 ID，而非增加同一条目的数量字段。
3. 点购物车“详情”：运行该实例属性对应的真实预览；Esc 关闭后返回详情按钮。
4. 清空时先取消，条目保留；再确认清空，条目和所有归属移除。
5. 四类页面 Story 显示官网、内容页、管理页、账户页；Button 和公共页头仍待明确选择。
6. 给 SiteHeader 同时勾官网和内容页，再给 Button 选官网；确认后展开“实际确认事件”，查看真实 `project`、`inputKey` 和会话 `alternatives`。候选仍为空。
7. 移除 SiteHeader：各页的同一来源 ID 全部清理，`planConfirmed` 变 false。
8. 删除有组件的官网：未选目标时不能确认；取消后页面和车不变。选择内容页后移动并删除：车不减少，归属迁移。
9. 新建“帮助”，重命名“帮助中心”，删除空页。
10. 导航冲突 Story 中分别试“设为备选”“恢复为主导航”“保留此导航”；保留操作让另一导航待分配，再将其移至新页面即可完成归属。
11. 既有工作稿 Story 复制 Hero：候选显示过期；展开当前项目，原 candidates、workingDoc、revision、sourceVariantId 和历史 sourceCart 不变。
12. 手机下聚焦矩阵，用左右方向键或触屏横滑：组件名称固定，页面列局部滚动，不产生全页水平滚动。

## 实际证据

| 文件 | 内容 |
| --- | --- |
| `browser-results.json` | 完整关键旅程的实际结果，Chrome 156.0.8078.74，零 pageerror |
| `render-results.json` | 根据视觉检查修正后的三视口结果，含固定行头与键盘横滚 |
| `grouping-1440.png`、`grouping-768.png`、`grouping-375.png` | 实际 1440×900、768×1024、375×812 视口，完整页面截图 |
| `grouping-mobile-matrix.png` | 手机局部横滚后仍保留实例名称 |
| `browser-failure-02-target-label.json`、`.png` | 修复前目标选择标签的失败证据；补明确 aria-label 后完整旅程通过 |
| `storybook-build.txt` | 最终 Storybook 构建日志，退出 0；保留 chunk-size/performance 提示 |

执行脚本在 `showcase/app/src/features/studio/cart/browser-check.mjs`；最终响应式复核在同目录 `render-check.mjs`。截图已打开人工查看，仅作验收材料，没有建立像素基线。

备选导航是本次会话的明确选择，不写入 StudioProject 新字段；任何分组/购物车变化都会要求重新选择。下一模块接入确认事件时须处理备选元数据，不能把它当成第二个主导航。
