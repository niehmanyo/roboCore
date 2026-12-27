# Ultron 维护入口

先看 README.md 和本文件。需求与验收按需读 docs/PRODUCT.md，协议变更读 docs/ARCHITECTURE.md。不要批量加载数据库、截图或历史对话。
- 服务、存储、动作白名单在 core.py，界面与独立预览在 index.html。动作变化时同步修改两端及测试。
- 运行 python3 -m unittest discover -s tests -v。界面改动再跑 tests/browser.py。注明实际验证平台。
- 保持默认仅本机监听。不得提交数据库、配对码或家庭原始数据。设备状态必须注明模拟或真实来源。
- 后续接入 GitHub 时从默认分支创建独立主题分支，提交 PR 供审阅。Ultron 位于仓库的 Ultron 子目录，以下命令均在该目录运行。与 ROS 2 及 Spatial 保持运行时隔离。

0.4 增加 agent.py（意图、审批、模型适配）、run.py（交互、自检）、Mac.command（本机引导）。协议测试用 tests/test_agent.py 的回环假服务。真实模型必须另跑 python3 run.py --doctor。不要把规则回退计入推理通过率。

评测入口 Benchmark.command、benchmark/runner.py。先读 docs/BENCHMARK.md。修改评测协议同步更新 policy.py、cases.json、cases.csv 与 tests/test_benchmark.py。不要提交 results 或把测试替身的数字当成真实成绩。
