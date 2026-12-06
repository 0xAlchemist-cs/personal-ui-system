# 更新 Proof Serif 标题字形

刊名在三页页眉，篇名还出现在索引与另一篇文末。更新后取得固定版 [SourceHanSerifCN-Bold.otf](https://raw.githubusercontent.com/adobe-fonts/source-han-serif/7889f11bf31170b5d092a083b357c8c8130f89e0/SubsetOTF/CN/SourceHanSerifCN-Bold.otf)（Adobe 思源宋体 CN Bold 2.003R），用 Python、FontTools 与 Brotli 执行 `python subset-proof-serif.py <原字体路径>`。脚本从三页的标题及指定显示字抽取码点，补 ASCII 字母、数字和符号；当前为 134 个码点。保留 [OFL](media/OFL.txt) 和 [字体归属](media/FONT-NOTICE.txt)，派生字体名为 Proof Serif。

断网复看 375 px 的改动标题，检查浏览器 Rendered Fonts 实际命中 Proof Serif，再临时移除该字体确认回退无缺字。当前子集只覆盖本刊标题；正文和字体回退由系统提供。
