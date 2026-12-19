# Day 01 — ROS2 整体架构与消息发布

状态：理论已讲，实验与面试待验收。基准 ROS2 Humble。

## 架构
ROS2 是分布式机器人软件框架，不是操作系统。Node 是逻辑模块，Process 是地址空间与资源隔离单位，Thread 才是实际执行单位。Executor 选择并执行就绪回调，Callback Group 约束并发；不等于自动创建线程。

应用 → rclcpp/rclpy（语言接口）→ rcl（公共 C 核心）→ rmw（中间件抽象）→ Fast DDS / Cyclone DDS → 传输层。rmw 的意义是依赖倒置与适配，不保证供应商行为完全一致。DDS 提供发现、数据分发、QoS；不保证系统硬实时。

常规发布：Publisher::publish → do_inter_process_publish → rcl_publish → rmw_publish → 具体 RMW；Fast DDS 路径进入 DataWriter 写入。进程内路径可能绕过 DDS；有进程外订阅者等情况仍可能需要常规路径。接收端通常由中间件维护数据就绪状态，Executor 等待、take 并执行回调。WaitSet 类似事件就绪等待抽象，不等同于 epoll。

## 句柄 Handle
句柄是访问/标识资源的凭据，不是特定数据类型。可以是整数索引（Linux FD）、不透明指针（相机 SDK）、包含实现指针的结构体。FD 是进程描述符表索引；指针句柄可能直接指向 SDK 的资源对象。句柄不自动保证线程安全或生命周期有效。
ROS2 C++ Publisher 持有 rcl_publisher_t；其 impl 关联 rcl 内部实现，然后关联 rmw_handle。与 PImpl 思想相似。资源创建、使用、销毁需要协调；RAII 可以帮助管理所有权，不替代并发保护。

## 序列化 Serialization
按约定编码将对象数据转化为字节流；反序列化重建数据。不是仅转换字符串。
自定义示例：两个 uint32_t（42, 100），小端、无额外头部：
    2A 00 00 00 64 00 00 00
接收端需共享字段类型、顺序、字节序。JSON 也是一种序列化形式。直接 memcpy 带 vector 的对象不能传递实际堆数据，还需考虑 padding、alignment、endianness、ABI。ROS2 DDS 常见路径采用 CDR/XCDR 编码，具体支持由实现决定。Type Support 提供消息类型相关信息，允许通用 C 发布接口接收 void 指针；调用者必须保证类型匹配。
1080p RGB8 30 FPS 像素数据约 178 MiB/s，重复复制和序列化消耗内存带宽。注意，同进程不必然零拷贝。

## 异步与非阻塞
异步通信（Asynchronous Communication）：发送方与接收方的业务完成在时间上解耦，例如发布图像不用等待视觉回调处理完。
非阻塞（Non-blocking）：当前调用在资源未就绪时不会等待资源满足才返回，例如 try_push 成功/失败立即返回。并不保证固定执行耗时，更不等于 lock-free 或 wait-free。
两者是独立维度：异步提交可在队列满时等待空间；非阻塞的 try_read 立即返回数据或 EAGAIN，并非自动异步完成通知。Async API 也可以通过 future.get() 引入等待。
rcl_publish 可能阻塞，取决于 RMW、QoS、资源状态；RELIABLE 不是保证永不丢失或不阻塞。publish 返回不代表订阅者回调已完成。
EtherCAT 1ms 周期控制应避免未验证的阻塞路径，把状态传递到有界缓存，再由独立非实时线程发布；需要明确过载处理、数据一致性、最大抖动及延迟预算。

## 工程权衡
跨进程增强隔离，进程内通信可以降低成本但共享地址空间。故障隔离、数据所有权、缓存增长、实时调度都应测试。

## 核心阅读入口
- [rclcpp Humble publisher.hpp](https://github.com/ros2/rclcpp/blob/humble/rclcpp/include/rclcpp/publisher.hpp)
- [rcl Humble publisher.c](https://github.com/ros2/rcl/blob/humble/rcl/src/rcl/publisher.c)
- [Humble rcl_publish 接口文档](https://api.nav2.org/humble/html/publisher_8h.html)
- [Humble rcl 内部 Publisher](https://api.nav2.org/humble/html/structrcl__publisher__impl__s.html)
- [rmw_fastrtps](https://github.com/ros2/rmw_fastrtps/tree/humble)

以上调用链是典型路径，不是对本地全部构建版本的完整审计。
