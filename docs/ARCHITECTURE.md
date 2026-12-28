# 0.1 运行边界

客户端为浏览器。Core 先采用 Python 标准库便于 Mac 本地启动。将来 MCU 固件可使用 C++。所有业务状态由 Core 管理，移动端和桌面端共用协议。file 模式通过内存模拟演示，不访问服务。

- 每次启动生成共享随机配对码。页面从 URL fragment 读取后清理地址，配对成功后存入 sessionStorage。API 使用 Authorization: Bearer <code>。没有独立用户身份或分级授权。
- GET /api/state 返回 mode、lamp、window、revision、events。window 为 true 表示打开。事件为 UTC 时间和说明组成的数组，最新优先。
- POST /api/action 接收 {"revision":0,"action":"away"}。允许 home、focus、away、lamp、window。后两项仅模拟翻转状态。成功返回 200 和新状态。401 重新配对，400 参数非法，409 返回最新状态供人工核对，禁止盲重试。
- SQLite 每条事件含完整快照。写入在同一个事务中比较版本并追加。界面只显示最近 20 条，磁盘记录持续增长，尚无自动清理。当前仅供可信网络的模拟数据验证。

真实设备接入前分离期望状态、实测状态与最近在线时间，命令发送成功不能视为执行成功。

## 0.4 本地指令协议

- run.py 和 HTTP 入口共享 Agent 类。认证沿用上文。POST /api/ask 接收 {"text":"关闭书房灯"}，输出 source、intent、latency_ms、revision、reply。写操作另含 ticket、expires_in。仅当 source 为 qwen3:4b-instruct 时实际使用了模型输出。
- POST /api/confirm 接收 {"ticket":"上一步返回的值","approve":true}，false 取消。60 秒、仅一次，410 表示票据失效，409 表示状态冲突，429 表示忙。重新询问并人工核对，禁止自动确认。旧 /api/action 保留模拟面板直接操作能力。
- 单进程同时只允许一次推理。固定回环地址 127.0.0.1:11434，套接字超时 45 秒，4096 上下文，结构化枚举。拒绝多余字段。不执行模型生成的代码。CLI 与 HTTP 同时运行时各自有推理锁。
- 默认只监听本机。启用 --lan 会向同网段持配对码者开放全部接口，包括磁盘余量查询。没有加密、逐用户权限和独立设备身份，不能直接用来控制真实家庭设备。

## 0.6 随身管家

- GET /mobile 只返回单页，不开放任意文件路径。手机链接片段中的随机码由浏览器清除后 POST /api/pair，输入 {"code":"…"}，返回 {"key":"…"}。内存锁保证 300 秒内仅首次成功，之后均为 401。凭证仅放 sessionStorage，后续沿用 Bearer。纯 HTTP 无法抵御链路窃听或篡改。
- 每个服务进程一个手机凭证。手机可查询 /api/state、/api/host，发送 /api/ask 和 /api/confirm，访问 /api/action 返回 403。POST /api/logout 撤销手机凭证。Mac 使用原管理员凭证，断开只清除本页会话。重启撤销所有票据。仍无多人身份隔离。提案在服务端 60 秒后失效，冲突、网络中断均不自动重发。SQLite 只记录家庭状态变更，不记录对话原文。
- GET /api/host 提供只读快照，进程内缓存 5 秒。macOS 使用 top 第二次采样的 100 − idle、PhysMem used 和 sysctl 物理容量，磁盘为用户目录所在盘。内存使用量不代表内存压力。Ollama 仅查询本机 tags 和 ps，分开表示服务可达、4B 已安装和已加载。缺失值返回 null，非 Mac 不推测 CPU 和内存。采样命令及参数固定。
- 手机前台每 3 秒同步家庭状态，每 30 秒读取主机指标。按钮“主机状态”走固定的只读请求，不经过推理。其余文字复用单意图 Agent，明确标记规则回退。页面刷新后不恢复对话与待确认操作。
