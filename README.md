# Ultron · 本地 AI 智能管家

Ultron 0.5 在 Mac 上用中文理解家庭指令，支持模拟灯光控制、离家检查与事件追踪。当前优先验证 Mac mini M4（16 GB）运行 Qwen3 的效果。设备均为模拟，磁盘容量来自本机。推理走本机 Ollama，无需云端 API Key。

[评测指南](docs/BENCHMARK.md) · [产品路线](docs/PRODUCT.md) · [架构与接口](docs/ARCHITECTURE.md) · [开发指南](AGENTS.md)

## 在 Mac 上对比 4B 与 8B

安装 Python 3.10+ 和 [Ollama for Mac](https://ollama.com/download/mac)，打开 Ollama。所有命令都在仓库根目录运行。下载 ZIP 后，在终端输入 `cd` 加空格，将包含 `Benchmark.command` 的文件夹拖入终端，按回车。

```bash
bash Benchmark.command --smoke
```

快测为每款模型各跑 7 题。首次运行会下载缺少的模型，两款合计约 7.7 GB，建议预留 12 GB。快测正常后运行全量评测。

```bash
bash Benchmark.command
```

每款模型依次完成同一套 100 条中文家庭指令。结束后打开本地报告，也可在 `results/` 下找到本次的 `report.html`。先看两边是否都完成 100 题，再对比错误写入、完整命中率和 P95 延迟。中断续跑及指标定义见[评测指南](docs/BENCHMARK.md)。评测使用独立模拟环境，运行期间请暂停其他推理任务。

## 选择体验入口

| 目标 | 在根目录运行 | 数据来源 |
|---|---|---|
| 与管家文字对话 | `bash Mac.command` | 默认 4B，本地状态库 |
| 在浏览器查看家庭状态 | `python3 core.py --open` | 与终端共用本机 SQLite |
| 浏览晨光白瓷界面 | `python3 -m http.server 8080 --bind 127.0.0.1 --directory porcelain` | [打开预览](http://127.0.0.1:8080/)，独立模拟，尚未连接 Core 或评测报告 |

## 验证本地对话

运行 `bash Mac.command`。脚本会先自检，若 Ollama 命令已安装但缺少模型，会先询问是否下载。也可手动执行下面三步。

```sh
ollama pull qwen3:4b-instruct
python3 run.py --doctor
python3 run.py
```

自检调用真实模型分类两条中文指令，在临时数据库检查确认流程，不会写入日常状态。退出码 0 表示通过，1 表示运行时或模型缺失，2 表示模型回答不符合预期，3 表示模拟执行失败。终端每次输出来源和耗时，rules 表示规则回退，不计作模型验收成功。若未通过，先确认 ollama list 中有对应模型，退出其他大内存程序后重试。

### 示例对话

1. 输入“查看磁盘空间”，确认返回当前主机真实可用容量。仅在本机读取，不发送给模型。
2. 输入“家庭状态”，读取模拟书房灯和客厅窗。输入“关闭书房灯”，第一次回车取消，第二次输入 y 执行。灯本就关闭时先打开。
3. 输入 /quit，重新运行 python3 run.py 核实状态仍保留。可另开一个终端运行 python3 core.py --open 查看早期面板与事件。两个进程共享同一目录的 SQLite，但待确认票据只在原进程生效。

模型只收到本次问题及分类规则，未接云端、真实智能家居和语音。所有灯光及门窗为模拟数据。规则回退仅支持固定短句，参见 agent.py 里的 RULES。想重新测试，停止服务后把 ultron.sqlite 移至备份位置。

## 可选的早期双端面板

- 独立演示可直接在桌面浏览器打开 index.html。刷新即重置，没有跨端同步。
- 本地服务需要 Python 3.10+，无第三方依赖。在仓库根目录打开终端执行以下命令。

```sh
python3 core.py --open
```

- 若要在同一个可信 Wi-Fi 下测试手机，先按 Ctrl+C 停止本地版，再执行以下命令。

```sh
python3 core.py --lan --open
```

手机访问终端打印的手机地址。可省略 # 和后面的内容，改为在页面输入终端配对码。若有 VPN 或多网卡，请使用 Mac 当前 Wi-Fi IPv4 地址替换打印的 IP。端口冲突可附加 --port 8877。只在可信网络使用，HTTP 没有传输加密。不要做公网端口映射或分享配对链接。结束后 Ctrl+C。重启后配对码更新。

### 双端同步验证

1. 确认客厅窗处于打开状态，手机选择离家。灯熄灭，出现未关窗提醒。
2. 在 Mac 点击客厅窗模拟关闭。前台手机页面约 2 秒内刷新，提醒消失，事件记录保留。
3. 重启服务，用新链接确认模式和事件仍存在。停止后移走 ultron.sqlite 可恢复初始演示数据。

## 开发测试

测试命令为 python3 -m unittest discover -s tests -v。可选双端 UI 测试需要 Python Playwright 和 Chromium，执行 python3 tests/browser.py。使用自定义 Chromium 时设置 CHROMIUM 环境变量。
