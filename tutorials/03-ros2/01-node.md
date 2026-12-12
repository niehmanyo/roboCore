# Workspace、Package 与 Node

Workspace 是多包工程，src 存源代码；colcon build 生成 build、install、log，不应提交生成目录。Package 是构建/分发单元，可含多个 Node 或仅含资源（如 URDF）。package.xml 声明依赖，CMakeLists.txt 定义构建。

## Lab 01
独立实现见 [PR #1](https://github.com/niehmanyo/roboCore/pull/1)。MotorMonitor 模拟每秒打印温度，初始 25°C，每次加 0.5。核心：
```cpp
timer_ = create_wall_timer(1000ms, [this] {
    RCLCPP_INFO(get_logger(), "Motor temperature: %.1f C", temperature_);
    temperature_ += 0.5;
});
```
timer_ 保持对象生命周期；Node 提供 Timer、Logger、通信等接口，spin 调度回调。当前仅日志，不是业务温度 Topic。

Mac 检出 PR 后在容器内：
```bash
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
colcon build --packages-select robocore_monitor --symlink-install
source install/setup.bash
ros2 run robocore_monitor motor_monitor
```
另开容器 Shell 执行 ros2 node list、ros2 node info /motor_monitor。修改 1000ms 为 500ms 后重新编译观察。此实验尚未确认验收。
