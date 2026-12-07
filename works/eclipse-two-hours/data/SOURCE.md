# 2024-04-08 · ERCOT 数据出处

## 五条小时记录

固定输入为 Catalyst Cooperative 的 [PUDL Raw EIA Form 930 v96.0.0（DOI 10.5281/zenodo.23136434，2026-10-11）](https://zenodo.org/records/23136434)：[eia930-2024half1.zip](https://zenodo.org/records/23136434/files/eia930-2024half1.zip?download=1) 内的 `eia930-2024half1-balance.csv`。保留表头与原文件 **63505–63509** 五条完整记录（表头计为第 1 行），在本地 [CSV 节选](erco-2024-04-08.csv) 中对应第 2–6 行。

2026-12-07 另行下载 [EIA 官方 2024 上半年 Balance CSV](https://www.eia.gov/electricity/gridmonitor/sixMonthFiles/EIA930_BALANCE_2024_Jan_Jun.csv)（响应 Last-Modified：2026-12-06 15:44:43 GMT），核对表头、五条原始记录与行号完全相同。数据来源：U.S. Energy Information Administration, Form EIA-930, 2024 年上半年；[EIA 的公开资料使用说明](https://www.eia.gov/about/copyrights_reuse.php)允许使用及转载该机构数据。

| 原始字段 | 取法 |
| --- | --- |
| `Balancing Authority`；`Region` | `ERCO`（ERCOT）且 `TEX`（Texas）。取单一平衡机构记录，不使用区域汇总。 |
| `Data Date`；`Hour Number` | `04/08/2024`；12、13、14、15、16。 |
| `Local Time at End of Hour`；`UTC Time at End of Hour` | 本地终点 12:00–16:00，依次对应 UTC 17:00–21:00。当天本地为 CDT（UTC−05:00）；每个图格从终点倒推一小时。 |
| `Net Generation (MW) from Solar`；`Net Generation (MW) from Natural Gas` | 太阳能与天然气的净发电平均功率。取未带 `(Imputed)` 或 `(Adjusted)` 的原始两列，五条均非空。保留其他列原样，包括空值，不用于页面计算。 |

[EIA-930 口径](https://www.eia.gov/electricity/930-content/about.html)规定小时值是**该小时内时间加权的平均功率**。MW 和 GW 都是功率单位：绘图只除以 1,000 得到 GW；对读直接用原始整数 MW 做 B − A。横线的宽度表示观测时段，横线的高度表示这一小时的平均，不能读作逐分钟轨迹。净发电仅含 ERCOT 管理或能观测的机组，通常不含屋顶光伏。

## 事件档案与读数边界

- [ERCOT 四月月报，第 3 页，Total Solar Eclipse Recap](https://www.ercot.com/files/docs/2024/04/30/ERCOT-Monthly-April-2024.pdf#page=3)：约 12:10–15:10 CDT 的太阳能影响窗口；日食开始时瞬时峰值 13.8 GW，13:36 为 0.7 GW，约 15:10 回到 13.8 GW 左右。事件轨只放运行方给出的时间与窗口；瞬时功率放在复盘单独读取。运营措施来自这份复盘的文字。
- [ERCOT 3 月 28 日市场通告 M-B032824-01](https://www.ercot.com/services/comm/mkt_notices/M-B032824-01)：提前通知相同的大致影响窗口。时间图引用事后复盘，不使用通告中的预期作为观测值。
- [EIA 4 月 12 日事后分析](https://www.eia.gov/TODAYinENERGY/detail.php?id=61824)：把天然气列为填补太阳能发电下降的主要来源，并提到当天云量影响。该文并用 ERCOT 五分钟资料和 EIA 小时资料；本页只计算上面冻结的 EIA 原始两列，不用文章的约数倒推精确值。
- 两列足以检查升降方向和幅度，不能还原分钟曲线、整个电网的平衡或调度命令。此切片没有无日食对照，也没有剥离云量或需求变化；没有估算因果贡献。

## 复算

在作品目录，使用 Python 3 标准库：

```powershell
python data/rebuild.py --check
```

从归档重新核对时，把下载的 ZIP 及可选的 EIA 官方 CSV 路径传给 `--archive`、`--official`；搭配 `--check` 只核对，不覆盖本地文件。不加 `--check` 会重写本地节选和浏览器所用的 [hours.js](hours.js)。页面不依赖 Python。

| 对读（CDT） | 原始行 | 太阳能 B − A（MW） | 天然气 B − A（MW） |
| --- | --- | ---: | ---: |
| 12:00–13:00 → 13:00–14:00 | 63506 → 63507 | 3,397 − 12,289 = **−8,892** | 26,446 − 20,191 = **+6,255** |
| 13:00–14:00 → 14:00–15:00 | 63507 → 63508 | 10,876 − 3,397 = **+7,479** | 20,551 − 26,446 = **−5,895** |
