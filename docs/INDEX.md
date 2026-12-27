# 按任务找代码

从 [协作规则](../AGENTS.md) 进入，选择最接近任务的一行。路径相对本文件。优先读入口，细节按需展开。

| 任务 | 首选入口 | 深入定位 |
|---|---|---|
| Ultron 本地模型评测 | [Mac 快速启动](../Ultron/README.md) | [100 条用例与报告](../Ultron/docs/BENCHMARK.md) · [维护说明](../Ultron/AGENTS.md) |
| 接续开发、核实版本 | [状态快照](STATUS.md) | [项目目标与边界](../README.md) |
| 相机采集、退出、所有权 | [相机包说明](../ros2_ws/src/robocore_camera_pipeline/README.md) | [采集线程](../ros2_ws/src/robocore_camera_pipeline/src/camera_node.cpp) · [设备接口](../ros2_ws/src/robocore_camera_pipeline/include/robocore_camera_pipeline/camera.hpp) |
| 图像延迟、QoS 对照 | [实验步骤](../ros2_ws/src/robocore_camera_pipeline/README.md) | [端点配置](../ros2_ws/src/robocore_camera_pipeline/include/robocore_camera_pipeline/qos.hpp) · [统计口径](../ros2_ws/src/robocore_camera_pipeline/src/vision_node.cpp) |
| 相机测试与构建 | [Mock 测试](../ros2_ws/src/robocore_camera_pipeline/test/mock_camera_test.cpp) | [CMake 目标](../ros2_ws/src/robocore_camera_pipeline/CMakeLists.txt) |
| Executor 与回调组 | [实验说明](../ros2_ws/src/robocore_executor_lab/README.md) | [调度实验](../ros2_ws/src/robocore_executor_lab/src/executor_lab.cpp) |
| Node 与 Timer | [Monitor](../ros2_ws/src/robocore_monitor/README.md) | [模拟温度](../ros2_ws/src/robocore_monitor/src/motor_monitor.cpp) |
| 机械臂与 RViz | [URDF](../ros2_ws/src/robocore_description/urdf/arm.urdf) | [启动文件](../ros2_ws/src/robocore_description/launch/display.launch.py) |
| Spatial 五页工站 | [操作与边界](../web/spatial/README.md) | [机械臂](../web/spatial/arm.js) · [数据与交互](../web/spatial/ui.js) |
| 浏览器与运动学 | [入口](../index.html) · [Studio](../web/studio.js) | [计算](../web/kinematics.js) · [测试](../web/test.js) |
| 环境与课程 | [Docker](../tutorials/02-environment/01-docker-ros2.md) · [课程总览](../tutorials/README.md) | [Runtime 分课索引](../tutorials/05-runtime/README.md) · [Day 3](../tutorials/05-runtime/day03-qos.md) |
