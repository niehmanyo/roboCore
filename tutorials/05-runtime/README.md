# ROS2 系统软件社招冲刺

基准：C++17 / Ubuntu 22.04 / ROS2 Humble。面向工业设备软件工程师；侧重设计动机、源码、工程权衡和验证。21 天为计划目标，通过考核可压缩至 14 天。

## 课程路线
| Day | 主题 | 实战 |
|---|---|---|
| 1 | ROS2 架构、发布调用链、句柄、序列化、异步与非阻塞 | 源码定位、字节编码、通信语义 |
| 2 | DDS、RTPS、Discovery | 跨进程通信与抓包 |
| 3 | QoS | 丢包、积压与兼容性 |
| 4 | Type Support、序列化、IPC | 延迟测试 |
| 5 | Executor、WaitSet | 源码追踪 |
| 6 | Callback Group | 死锁与并发实验 |
| 7 | Intra-process、共享内存、零拷贝 | 图像传输对比 |
| 8 | 内存池、Allocator | 图像缓冲池 |
| 9 | 实时性、调度抖动 | 周期任务实验 |
| 10 | Lifecycle | 设备状态管理 |
| 11 | Component、插件 | 可插拔设备驱动 |
| 12 | Watchdog、故障恢复 | 故障注入 |
| 13 | TF2、时间同步 | 模拟传感器数据流 |
| 14 | Benchmark、Tracing | 性能报告 |
| 15–18 | AimRT、Channel、RPC、Executor、算法流水线 | 框架对比与运行时原型 |
| 19–21 | C++/Linux、项目深挖、系统设计 | 模拟面试 |

## 当前课程
- [Day 01：架构与消息发布](day01-architecture.md)
- [Day 01：实战与面试考核](day01-lab.md)
- [Day 02：DDS、RTPS 与分布式通信](day02-dds-rtps.md)
- [Day 02：跨进程通信与发现实验](day02-lab.md)
- [Day 03：QoS 与相机流水线](day03-qos.md)

## 项目主线
RoboCore Runtime（设备抽象、状态机、调度、缓冲池、故障监控），通信性能实验，ROS2 与 AimRT 对比。指标：平均/P99 延迟、抖动、吞吐、CPU、内存、丢失率；实测后再写性能结论。

## 维护规则
每次新增课程记录：原理、核心源码、可复现实验、验收标准、面试回答与追问。区分已讲、待实测、已考核；每次独立分支及 PR，不直接修改 master。
