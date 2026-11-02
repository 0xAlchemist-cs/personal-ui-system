# 导航核心 focused 验证

2026-11-02，源码基线 `b34485e90b0a0acb414f4a4e3e2ee2b3e233f14f` 加本次 navigation 源码；范围见 [核心报告](../../../../docs/records/ui-studio-navigation-core.md)。

| 命令（仓库根目录） | 结果 | 原始日志 |
| --- | --- | --- |
| `npm --prefix showcase/app run test -- src/features/studio/navigation/navigation.test.ts` | exit 0，22 项通过 | [focused-test.txt](focused-test.txt) |
| `npm --prefix showcase/app run typecheck` | exit 0 | [typecheck.txt](typecheck.txt) |
| `showcase/app/node_modules/.bin/oxlint.cmd --deny-warnings showcase/app/src/features/studio/navigation` | exit 0，无 stdout/stderr | [targeted-lint.txt](targeted-lint.txt) |

首次 typecheck exit 2 的 [原始记录](typecheck-attempt-1.txt) 保留；测试中的 saved 变量改用已有项目类型后复测通过，运行断言和生产实现未变。初次 targeted lint 无输出未生成文件，最终用上述明确 `.cmd` 命令复核并记录退出码。

只在写入和读取边界注入明确适配器，消费真实命令/history/saver/parseProjectRecord。未接产品导航、未访问真实用户库、不提供浏览器或默认首页通过结论。
