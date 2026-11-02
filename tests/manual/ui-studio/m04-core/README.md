# M04 核心测试证据

受检代码：`8f8ebc7c661087c7b082f15f4fcb8a1cf5ce77c1`。运行环境与范围见 [核心报告](../../../../docs/records/ui-studio-m04-core.md)。

| 最终命令（cwd 为 showcase/app） | 退出码 | 输出 |
| --- | --- | --- |
| `node node_modules/vitest/vitest.mjs run src/features/studio/layouts/generate.test.ts` | 0，16/16 | [focused-tests.txt](focused-tests.txt) |
| `npm run typecheck` | 0 | [typecheck.txt](typecheck.txt) |
| `npm run lint` | 0 | [lint.txt](lint.txt) |

最终 focused 开始于本机09:02:15，16项实际输出断言通过；无产品浏览器或截图证据，本目录只记录核心逻辑。应用锁文件未变。

## 修正前的实际结果

1. 首次 `npm run typecheck` 退出1：`signature.ts(14,160): error TS2769: No overload matches this call`，`Object.keys(style)` 的 style 被推导为元组两元素的联合；将 map 返回值标注 `as const` 修正。
2. 首次 focused（08:57:32）退出1：15项中14通过、1失败，失败用例为 `ignores all instance IDs and colors but includes layout fields, nesting, gap and device widths`。测试把已有 `tablet:{widthMode:'fill'}` 替换为仅颜色的对象，实际改变了布局，所以签名正确不相等；测试改为合并原 tablet 覆盖，不降低签名断言。
3. 08:59:26 的 focused 为15/15、typecheck退出0；lint退出1：`generate.test.ts:55:53`、`:230:54` 的解构参数 `_` 未使用。改为显式 `{id,title,kind}` 投影。
4. 09:00:40 的16项 focused、类型、lint均退出0；之后在同一筛选邻接用例加入混合Hero页面，并修正无关内容放在结果组外，再运行最终记录中的同三条命令，均退出0。

这些记录区分原失败与最终通过，不把无异常执行当作行为断言。日志中原始 cwd 是本机运行位置，不是应用依赖。
