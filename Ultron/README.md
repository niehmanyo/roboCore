# Ultron 0.5 · 本地模型评测版

首次评测先看 [评测指南](docs/BENCHMARK.md)。在本目录执行 bash Benchmark.command --smoke 快测，执行 bash Benchmark.command 全测。需要 Python 3.10+ 和本机 Ollama。成绩保存在 results 下，模型权重与历史结果不随包分发。

- benchmark/ 包含 100 条测试、校验与模拟执行、计时与资源采样、可筛选对比报告。
- Mac.command 启动原有 Core 0.4 交互会话，仍默认使用 4B。不要和评测同时启动。
- porcelain/ 为独立白瓷前端快照。可用 python3 -m http.server 8080 --bind 127.0.0.1 --directory porcelain 后访问 http://127.0.0.1:8080 。该模拟前端不显示真实跑分，不连接 Core。根目录 index.html 是旧版状态面板。
- python3 -m unittest discover -s tests -v 使用本地模拟服务验证协议，不依赖下载模型。

# Ultron Core 0.4 · Mac 本地验收版

这次沿用 0.1 的 Core 状态库，增加本地模型与终端。在线白瓷站点和这里的服务仍然分开。压缩包不含模型权重、配对码或私人数据库。

## 在 Mac 上启动

解压后在终端进入 Ultron 文件夹。需要 Python 3.10+。使用 [Ollama for Mac](https://ollama.com/download/mac) 安装并启动本地运行时。无第三方 Python 依赖。

```sh
bash Mac.command
```

脚本会先自检，若 Ollama 命令已安装但缺少模型，会先询问是否下载。也可手动执行下面三步。

```sh
ollama pull qwen3:4b-instruct
python3 run.py --doctor
python3 run.py
```

自检调用真实模型分类两条中文指令，在临时数据库检查确认流程，不会写入日常状态。退出码 0 表示通过，1 表示运行时或模型缺失，2 表示模型回答不符合预期，3 表示模拟执行失败。终端每次输出来源和耗时，rules 表示规则回退，不计作模型验收成功。若未通过，先确认 ollama list 中有对应模型，退出其他大内存程序后重试。

## 第一次验收

1. 输入“查看磁盘空间”，确认返回当前主机真实可用容量。仅在本机读取，不发送给模型。
2. 输入“家庭状态”，读取模拟书房灯和客厅窗。输入“关闭书房灯”，第一次回车取消，第二次输入 y 执行。灯本就关闭时先打开。
3. 输入 /quit，重新运行 python3 run.py 核实状态仍保留。可另开一个终端运行 python3 core.py --open 查看早期面板与事件。两个进程共享同一目录的 SQLite，但待确认票据只在原进程生效。

模型只收到本次问题及分类规则，未接云端、真实智能家居和语音。所有灯光及门窗为模拟数据。规则回退仅支持固定短句，参见 agent.py 里的 RULES。想重新测试，停止服务后把 ultron.sqlite 移至备份位置。

## 可选的早期双端面板

- 独立演示可直接在桌面浏览器打开 index.html。刷新即重置，没有跨端同步。
- 本地服务需要 Python 3.10+，无第三方依赖。在解压后的 Ultron 目录打开终端执行以下命令。

```sh
python3 core.py --open
```

- 若要在同一个可信 Wi-Fi 下测试手机，先按 Ctrl+C 停止本地版，再执行以下命令。

```sh
python3 core.py --lan --open
```

手机访问终端打印的手机地址。可省略 # 和后面的内容，改为在页面输入终端配对码。若有 VPN 或多网卡，请使用 Mac 当前 Wi-Fi IPv4 地址替换打印的 IP。端口冲突可附加 --port 8877。只在可信网络使用，HTTP 没有传输加密。不要做公网端口映射或分享配对链接。结束后 Ctrl+C。重启后配对码更新。

## 体验顺序

1. 确认客厅窗处于打开状态，手机选择离家。灯熄灭，出现未关窗提醒。
2. 在 Mac 点击客厅窗模拟关闭。前台手机页面约 2 秒内刷新，提醒消失，事件记录保留。
3. 重启服务，用新链接确认模式和事件仍存在。停止后移走 ultron.sqlite 可恢复初始演示数据。

测试命令为 python3 -m unittest discover -s tests -v。可选双端 UI 测试需要 Python Playwright 和 Chromium，执行 python3 tests/browser.py。使用自定义 Chromium 时设置 CHROMIUM 环境变量。

详见 [产品路线](docs/PRODUCT.md)、[架构和接口](docs/ARCHITECTURE.md)、[维护入口](AGENTS.md)。
