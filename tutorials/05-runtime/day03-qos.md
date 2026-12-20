# Day 03 — QoS 与相机流水线

## 原理

ROS2 Humble 的 QoS（Quality of Service）不只是队列。它定义通信双方对历史保留、可靠性、持久性、时限和活性的要求。DDS DataWriter 写入并管理发送历史；DataReader 接收并管理接收历史；Executor 取出样本并调度业务 callback；图像算法属于业务层，不属于 DDS。

- History / Depth: KEEP_LAST(N) 对 DDS 实例保存最近的 N 个样本（Image 通常为无键单实例）；具体缓存资源上限、背压和淘汰取决于实现。
- Reliability: RELIABLE 支持可靠传输与修复丢失，不代表应用一定处理每帧。BEST_EFFORT 不保证修复丢失。
- Compatibility: reliable writer 可以匹配 reliable 或 best_effort reader；best_effort writer 不能满足 reliable reader。其他匹配条件仍需满足。History depth 不需要相同。
- Lifespan: 从 DDS 样本源时间戳计算过期，不能自动知道图像 header.stamp 的采集时刻；采集数据新鲜度还需要业务时间戳校验。
- Deadline: 期望数据更新间隔，不是回调完成的硬实时截止时间。
- Durability: VOLATILE / TRANSIENT_LOCAL 控制晚加入读者能否获得历史数据（受缓存限制及匹配条件约束）。

## 源码和实战

[Camera Pipeline V1.1](../../ros2_ws/src/robocore_camera_pipeline/README.md)

采集线程 -> ROS publisher -> RMW/DDS Writer -> transport -> DDS Reader -> Executor -> 算法 callback。V1.1 让两个端点独立配置 qos_depth 和 qos_reliability，默认维持原有行为。

用户 V1.0 基线：双方约 30 FPS，九个订阅端平均延时窗口为 4.10、2.89、4.99、4.10、3.05、2.74、3.70、3.33、5.34 ms，窗口均值约 3.80 ms。该指标从采集开始到回调开始，并不包含本次算法执行时间。

下一轮保持发布端不变，只比较处理耗时 100ms、reader KEEP_LAST(10) 和 KEEP_LAST(1)；预期后者减少积压时的数据年龄，但不增加单线程处理容量。具体结果待测。

## 面试题与标准回答

1. RELIABLE 能否保证业务每帧均处理？不能，传输确认与业务消费确认是不同层的语义；有界历史、资源限制、过期、回调处理能力和故障都会影响最终消费。
2. 30 FPS 输入、100ms 单线程处理，depth=1 是否提高到 30 FPS？不能，理论消费能力约 10 FPS。它改变待处理数据保留策略，不改变算法耗时。
3. 如何判断图像是否还能用于控制？使用统一时间基准计算当前时间与采集 timestamp 的差，结合任务定义最大允许年龄；DDS Lifespan 只能补充中间件清理，不能替代业务校验。
4. QoS 和队列有什么区别？队列/历史仅为 QoS 的一部分；可靠性、匹配、时限、活性、持久性也是通信契约。
5. DDS 是否执行视觉算法？否。DDS 负责数据分发、缓存和传输协议；ROS Executor 调度回调，应用实现算法。

追问：如果要精确统计丢帧率，应添加什么标识和采样口径？如何区分发送端未成功发布、传输丢失、历史淘汰、业务主动拒绝？

参考：https://docs.ros.org/en/humble/Concepts/Intermediate/About-Quality-of-Service-Settings.html

状态：理论已讲；V1.0 基线已观察；V1.1 编译及对照实验待验证。
