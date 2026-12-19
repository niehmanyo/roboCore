# Day 01 — 源码实战与考核

状态：待本地执行与验收；没有虚构运行日志。

## 实验 1：定位发布调用链
在 ROS2 Humble 容器内执行：
```bash
source /opt/ros/humble/setup.bash
find /opt/ros/humble/include -name publisher.hpp
grep -nE 'do_inter_process_publish|rcl_publish\(' /opt/ros/humble/include/rclcpp/rclcpp/publisher.hpp
grep -n -A 8 '^rcl_publish(' /opt/ros/humble/include/rcl/rcl/publisher.h
```
安装路径不同则根据 find 结果调整。阅读架构笔记链接中的 rcl 和 RMW 源码，记录 publish 如何获得底层句柄及消息地址。安装包未必包含 C/C++ 实现文件。

## 实验 2：手动编码两个 uint32_t
新建临时 serialize.cpp：
```cpp
#include <array>
#include <cstdint>
#include <cstdio>

using Bytes = std::array<std::uint8_t, 8>;

void put(Bytes& b, unsigned off, std::uint32_t n) {
    for (unsigned i = 0; i < 4; ++i)
        b[off + i] = static_cast<std::uint8_t>(n >> (8 * i));
}
std::uint32_t get(const Bytes& b, unsigned off) {
    std::uint32_t n = 0;
    for (unsigned i = 0; i < 4; ++i)
        n |= std::uint32_t(b[off + i]) << (8 * i);
    return n;
}
int main() {
    Bytes b{};
    put(b, 0, 42);
    put(b, 4, 100);
    for (auto v : b) std::printf("%02X ", static_cast<unsigned>(v));
    std::printf("\n%lu %lu\n", static_cast<unsigned long>(get(b, 0)),
                static_cast<unsigned long>(get(b, 4)));
}
```
```bash
g++ -std=c++17 -Wall -Wextra serialize.cpp -o serialize
./serialize
```
预期（非实测）：2A 00 00 00 64 00 00 00；第二行 42 100。修改数值为 256 和 65536，观察字节序。这是教学协议，不是 CDR 报文。

## 实验 3：通信语义思考
容量为 1 的有界队列，消费者每次处理 100 ms。生产者分别采用等待队列空间的 push 和尝试提交的 try_push。分析队列满时生产者是否阻塞，消费者何时完成任务，失败时需要丢弃、合并或重试的策略。不使用睡眠实验推断硬实时保证。

## 面试考核（每题 20 分）
1. 为什么 rclcpp/rcl/rmw 分层？分别解决什么问题？
2. 从 publish 到 DDS 的典型路径怎样？句柄与 Type Support 的作用？
3. 异步通信是否意味着 publish 不阻塞？举反例。
4. Node、Executor、Callback Group、OS Thread 有何区别？
5. EtherCAT 1ms 周期线程如何向 ROS2 发布状态？如何处理背压与调度抖动？

答题要点：
1. 跨语言复用、中间件解耦、各层变化隔离；非简单重复封装。
2. rclcpp → rcl → rmw → DDS；句柄关联底层资源，Type Support 关联类型信息；说明进程内例外。
3. 异步语义和调用是否等待是正交属性；有界队列满可能阻塞，可靠性/资源策略影响行为。
4. Node 是逻辑单位，Executor 管理回调执行，Callback Group 管理并发资格，OS 线程执行。
5. 明确周期预算与最坏延迟；有界缓冲、避免阻塞、独立通信线程、可验证过载策略；没有实测不声明硬实时。

## 递进追问
- Handle 是 ID 还是指针？句柄失效如何处理？
- vector 为什么不能直接 memcpy 跨进程？
- Non-blocking、lock-free、wait-free 是一回事吗？
- 如果共享进程崩溃，其他 Node 会怎样？
- Reliable QoS 能否使慢消费者无限跟上？

及格线 80/100 且无核心概念错误。待用户作答后再记录评分。
