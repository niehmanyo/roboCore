# Lab 01 — Motor Monitor

## 维护入口

[节点源码](src/motor_monitor.cpp) 在一个进程中持有定时器和模拟温度。回调先打印再递增，timer_ 的生命周期应覆盖 spin。保持模拟输入与实际硬件读数的区别。当前没有业务温度话题，检查节点列表只能验证发现，打印节拍还需观察日志。构建目标见 [CMake](CMakeLists.txt)。

目标：理解 ROS2 Node、Timer 与 Executor 的关系。温度为模拟值，不连接实际设备，也尚未发布 Topic。

在 Mac 终端启动已有容器（如果已运行，直接 exec）：

```bash
docker start robocore-dev
docker exec -it robocore-dev bash
```

在容器内：

```bash
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
colcon build --packages-select robocore_monitor --symlink-install --cmake-args -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
source install/setup.bash
ros2 run robocore_monitor motor_monitor
```

预期每秒打印 25.0、25.5、26.0 等温度。另开 Mac 终端进入同一容器，source ROS2 与工作空间后执行 ros2 node list 和 ros2 node info /motor_monitor。Ctrl+C 停止节点。

练习：将定时器改为 500ms，重新编译运行；观察打印频率。思考为何 timer_ 必须保持存活、spin 为何阻塞。下一课再添加温度 Topic。

当前提交未在 ROS2 Humble 环境实际编译运行。维护者邮箱是占位值，Apache-2.0 为本教学包的选择，不改变其他包的许可。
