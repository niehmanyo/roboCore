# Executor Lab 工程实验

代码见 [独立 PR #2](https://github.com/niehmanyo/roboCore/pull/2)，基于 master 独立开发，不依赖 PR #1。尚未确认编译及运行验收。

模拟相机采集 100ms、曝光 20ms、图像处理 150ms，三个 Timer 约每秒触发。sleep_for 模拟阻塞任务，不测真实 CPU 图像计算。

Mac：
```bash
git status
gh pr checkout 2
docker start robocore-dev
docker exec -it robocore-dev bash
```
容器：
```bash
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
colcon build --packages-select robocore_executor_lab --symlink-install
source install/setup.bash
```

分别运行，Ctrl+C 停止后再换模式：
```bash
ros2 run robocore_executor_lab executor_lab single
ros2 run robocore_executor_lab executor_lab default
ros2 run robocore_executor_lab executor_lab reentrant
ros2 run robocore_executor_lab executor_lab split
```

| 模式 | 预期 | 理想任务完成时间 |
|---|---|---:|
| single | 单线程串行 | 270ms |
| default | 三线程，同默认组串行 | 270ms |
| reentrant | 三线程允许全部重叠 | 150ms |
| split | 硬件操作互斥，独立处理可重叠 | 150ms |

时间是假设同时就绪、无额外开销的示意，不是实测。日志包含 steady-clock 时间、Linux tid、START/END 和 active 原子计数快照；快照采样与日志顺序可能不同。观察区间重叠，不能推断持续 CPU 并行或精确调度等待时间。Mutex 保护日志，Atomic 保护统计。先比较 A/B，再比较 C/D。

记录实际日志、解释原因，再进入后续通信学习。
