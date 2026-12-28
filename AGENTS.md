# Ultron 维护入口

所有命令从仓库根目录运行。先读 [README](README.md)，再按任务选取相关文件。不要批量加载图片、模型输出、数据库或生成的前端依赖。

| 任务 | 入口 | 验证 |
|---|---|---|
| 场景与验收 | [产品路线](docs/PRODUCT.md) | 区分模拟数据、实机结果与规划 |
| 状态、配对、动作 | [接口说明](docs/ARCHITECTURE.md)、`core.py`、`index.html` | `tests/test_core.py`、`tests/browser.py` |
| 对话与确认 | `agent.py`、`run.py`、`Mac.command` | `tests/test_agent.py`，实机另跑 `python3 run.py --doctor` |
| 随身管家 | `Mobile.command`、`porcelain/mobile.html`、`core.py`、`host_status.py` | `tests/test_mobile.py`、`python3 tests/mobile_browser.py` |
| 模型对比 | [评测指南](docs/BENCHMARK.md)、`Benchmark.command`、`benchmark/runner.py` | `tests/test_benchmark.py`，实机快测后全测 |
| 晨光白瓷预览 | `porcelain/index.html`、`app.js`、`room.js`（均在 porcelain 内） | 单独启动预览，检查旋转、缩放与设备点击 |

- 从最新 master 创建独立分支，提交 PR 审阅。未经要求不合并。入口变化更新 README，对应协议与验收同步更新 docs 和测试。
- 运行 `python3 -m unittest discover -s tests -v`。状态面板变更另跑 `python3 tests/browser.py`。记录实际验证环境。模拟测试与规则回退不得计作真实推理成绩。
- 修改评测协议时同步检查 benchmark 下的 policy.py、cases.json、cases.csv 与报告。评测与日常对话协议独立。
- 服务默认仅监听本机。不得提交配对码、数据库、家庭原始数据、凭证或 results 目录。
