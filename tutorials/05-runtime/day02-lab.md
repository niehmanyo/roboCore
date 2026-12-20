# Day 02 — 跨进程通信与发现实验

环境：同一个 Ubuntu 22.04 / ROS2 Humble 容器开多个终端，使用现有 demo_nodes_cpp。若尚未安装示例包先检查 ros2 pkg executables demo_nodes_cpp。实验预期不等于实测结果。

## 1. 同域通信
终端 A：
```bash
source /opt/ros/humble/setup.bash
export ROS_DOMAIN_ID=10
ros2 run demo_nodes_cpp talker
```
终端 B：
```bash
source /opt/ros/humble/setup.bash
export ROS_DOMAIN_ID=10
ros2 run demo_nodes_cpp listener
```
预期：B 输出 Hello World 系列消息。此处两个独立进程，不必写死对方 IP。

终端 C（同域）：
```bash
source /opt/ros/humble/setup.bash
export ROS_DOMAIN_ID=10
ros2 topic info /chatter --verbose
```
记录端点名称、类型、GID、QoS，注意 CLI 也可能创建发现相关实体。

## 2. 不同域
保持 A 运行，在 B Ctrl+C 后重新启动：
```bash
export ROS_DOMAIN_ID=11
ros2 run demo_nodes_cpp listener
```
预期：默认配置无法收到 A 的数据。再停止 B、恢复 ROS_DOMAIN_ID=10 并启动，预期恢复。
仅改变已有 shell 的环境变量不会改变已经运行进程的 domain。

## 3. 同域不同主题
B 停止后执行：
```bash
export ROS_DOMAIN_ID=10
ros2 run demo_nodes_cpp listener --ros-args -r chatter:=other_chatter
```
预期节点可被发现，但 listener 不收到 /chatter 的数据；在 C 中用 ros2 node list / ros2 topic list 验证图信息。排除同域其他发布者干扰。若 CLI 缓存异常，在 C 的对应域中重启 daemon 再检查。

## 4. 可选抓包
在授权的本地容器/测试网内，若已有 tcpdump 和抓包权限，启动 A/B 之前抓包：
```bash
tcpdump -i any -n -s 0 -w /tmp/ros2-day02.pcap udp
```
停止后用 Wireshark 打开 pcap，显示过滤器 rtps，查找 SPDP/SEDP、DATA，以及可能存在的 HEARTBEAT/ACKNACK。若容器没有捕获权限/工具，可先完成前三项；同机共享内存路径可能使用户数据不出现在 UDP 抓包，不能据此判断没有通信。必要时后续配置明确的 UDP-only 测试环境。
 
## 面试考核
1. DDS、RTPS、UDP 的区别（20 分）
2. Participant 与 Node 是否一一对应，为什么（15 分）
3. SPDP 和 SEDP 分别发现什么，匹配依据（25 分）
4. 如何解释可靠 RTPS 基于 UDP 的样本重传（20 分）
5. 能看到节点但收不到消息，如何定位（20 分）

标准要点见理论笔记；要求能够解释发现和传输是不同阶段。80 分且无核心错误为通过。递进追问：组播受限如何发现？Domain ID 能否当安全隔离？为何可靠不等于实时？实验、分数及日志均待用户实际提供。
