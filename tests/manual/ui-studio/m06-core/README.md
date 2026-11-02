# M06 核心证据

`fixture-reference.zip` 可直接解压；`manifest.fixture.json` 是同包清单的副本。包中36张PNG全是明确标注的测试像素条，不是页面截图。

核对包内容：

```sh
python tests/manual/ui-studio/m06-core/verify_fixture.py
```

使用已存在的Python/Pillow；无需为应用安装它们。脚本检查ZIP读/CRC、完整文件集合、PNG可解码及各文档/页/设备/修订匹配，输出见 `zip-read.log`。

`focused.log` 为2文件22项测试；typecheck.log/lint.log为应用既有命令。`runtime-audit-before.json` 记录已纠正的fflate0.8.2问题，`runtime-audit.json` 是0.8.3的最终运行时审计。完整结果、接口及待前端依赖见 [核心报告](../../../../docs/records/ui-studio-m06-core.md) 和 [接口说明](../../../../docs/records/ui-studio-m06-interface.md)。

M06整体未验收，真实capture/ExportDialog/剪贴板/下载及页面旅程待前端恢复；这些文件不替代对应验收。
