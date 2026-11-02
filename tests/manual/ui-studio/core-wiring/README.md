# 核心组合路径证据

从仓库根运行：

```powershell
node tests/manual/ui-studio/core-wiring/browser-check.mjs
```

测试创建专用临时 Chrome profile 和随机本机 origin，启动/关闭独立 harness；不访问或清除用户真实 IndexedDB。完整说明与前端接线片段见 [核心接线报告](../../../../docs/records/ui-studio-core-wiring.md)。

- `browser-results.json`：最终4组组合断言、Chrome版本、profile/origin、时间及结果。
- `edited-session.json`：重开浏览器后读取的完整项目、有效导航备选 sidecar 和确认状态。
- `final-fixture.zip` / `all-fixture.zip`：恢复稿冻结后打包的真实 ZIP，PNG 是显式 TEST FIXTURE 透明像素条，不是页面截图。
- `final-manifest.json` / `all-manifest.json`：上述 ZIP 的 manifest 副本。
- `attempt-1.json`：harness 的 CJS Playwright import 解包失败；改为 createRequire 后修复。
- `attempt-2.json`：harness 把嵌套节点移动到根后，仍用旧根孩子数量计算末位索引；修正测试索引，保留原末位断言。
- `targeted-checks.txt`：mjs 语法检查、targeted lint 及最终组合运行退出码。

M05/M06/M07 成熟单模块证据分别见相邻 m05-core/m06-core/m07-core，本轮不重跑。真实产品 UI 和真实 capture 继续由前端验收。
