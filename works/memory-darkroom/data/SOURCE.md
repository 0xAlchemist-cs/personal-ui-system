# 公开数据底本｜NYU OMNI

底本为 NYU Computation and Cognition Lab 的 [OMNI 行为数据 Release 1](https://github.com/NYUCCL/omni_releases/blob/78d86bea97dac1feff7b66d86a0e1de4172bebca/data_release_1/omni_behav_data_release_April-2-2018.csv)，固定版本 `78d86bea97dac1feff7b66d86a0e1de4172bebca`。保留[原 MIT 许可](LICENSE.txt)；另见[研究组介绍](https://www.gureckislab.org/research/omni/)。

发布副本只带作品实际读取的 `delay_group == A`、`lith_word_studied == "kreida"` 的全 20 条：11 条答对，9 条未答对。原型中的 A 组汇总仍标明 20 名参与者 × 45 个词对、900 条观察（552 条答对）；未展示的其他 880 条未随附。数据来自公开实验，不是个人学习资料。

| 作品字段 | 发布口径 |
| --- | --- |
| `line` | 原 CSV 物理行号，表头是第 1 行；不以参与者编号作身份 |
| `cue`、`answer`、`response` | 提示词 `lith_word_studied`、目标 `eng_word_studied`、原作答 `eng_word_response` |
| `prediction` | `jol_value`，学习后对稍后能否回忆的主观百分比 |
| `correct` | `recall_accuracy`，发布评分；明确记为 0 才算未答对 |
| `minutes` | `study_test_lag`，从第五次学习到回忆测试，单位分钟；不是估计和测试之间的间隔 |

没有参与者 ID、绝对时间或原 CSV。重新构建时，从固定版取得 CSV，在本目录上一级运行 `python data/prepare.py <CSV 路径>`。标准库脚本核对间隔与两列时间戳之差，只写出上述字段。可用[第 4 行](https://github.com/NYUCCL/omni_releases/blob/78d86bea97dac1feff7b66d86a0e1de4172bebca/data_release_1/omni_behav_data_release_April-2-2018.csv#L4)复核 75%、`sword`、未答对与 21.22 分钟。
