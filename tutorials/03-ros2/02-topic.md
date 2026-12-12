# Topic、Publisher、Subscriber 与 DDS

电机模块不应直接调用所有 UI、安全和日志模块。发布者向有名称和类型的 Topic 发布，订阅者独立接收，实现解耦。Topic 不是独立中央服务器。常见 ROS2 DDS 架构为 rclcpp → rcl → RMW → DDS/RTPS → transport，支持发现、传输、QoS；默认不依赖 ROS1 Master。

```cpp
publisher_ = create_publisher<std_msgs::msg::Float64>("/motor_temperature", 10);
std_msgs::msg::Float64 msg;
msg.data = temperature_;
publisher_->publish(msg);
```

10 是 Keep Last 历史深度，不是发送频率。订阅端：
```cpp
subscription_ = create_subscription<std_msgs::msg::Float64>(
    "/motor_temperature", 10,
    [this](std_msgs::msg::Float64::SharedPtr msg) {
        checkTemperature(msg->data);
    });
```
以上为教学片段，完整包需要 std_msgs 依赖、成员声明等。60°C 告警仅为模拟阈值。

## CLI 实验
两个容器终端分别执行：
```bash
ros2 topic pub -r 1 /motor_temperature std_msgs/msg/Float64 "{data: 65.0}"
ros2 topic echo /motor_temperature
```
其他终端使用 ros2 topic list -t、ros2 topic info -v /motor_temperature、ros2 topic hz /motor_temperature。先 source ROS2 环境。

Topic 用于持续数据；Service 用于请求响应；Action 用于长任务、反馈与取消。QoS 深入待讲。
