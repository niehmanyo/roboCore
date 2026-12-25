# RoboCore Executor Lab

## 维护入口

[executor_lab.cpp](src/executor_lab.cpp) 保存三个定时器和回调组。入口按模式选择单线程或三线程执行器。日志锁只保护输出，不能替代设备互斥。核对 START/END 区间与线程 ID，不能只看活动计数。修改分组时重跑下方四种模式，特别检查 split 下采集与曝光的时间区间。构建目标见 [CMake](CMakeLists.txt)。

ROS2 Humble / Linux / C++17. No real hardware is used. Three timers in one node
become ready approximately every second, simulating camera acquisition (100 ms),
exposure (20 ms), and independent image processing (150 ms). Sleep simulates
blocking work, not CPU-intensive image processing. The reentrant experiment does
not access a real SDK.

## Build (inside the existing Docker container)

    source /opt/ros/humble/setup.bash
    cd /workspace/RoboCore/ros2_ws
    colcon build --packages-select robocore_executor_lab --symlink-install
    source install/setup.bash

## Run one mode at a time; Ctrl+C between runs

    ros2 run robocore_executor_lab executor_lab single
    ros2 run robocore_executor_lab executor_lab default
    ros2 run robocore_executor_lab executor_lab reentrant
    ros2 run robocore_executor_lab executor_lab split

| Mode | Executor threads | Groups | Expected overlap |
|---|---:|---|---|
| single | 1 | default exclusive | none |
| default | 3 | default exclusive | none |
| reentrant | 3 | one reentrant | all three may overlap |
| split | 3 | capture/exposure exclusive; processing reentrant | processing may overlap hardware; capture/exposure never overlap |

Each line logs elapsed steady-clock time in ms, Linux thread ID, START/END,
and an atomic active-count snapshot. The snapshot is sampled before acquiring
the logging mutex, so printed order and counts can differ under concurrency.
Use START/END intervals and thread IDs together; exact start order and timing
are not guaranteed. The count is not a measurement of CPU parallelism.
Timers are created sequentially and may not become ready at precisely the
same instant. Do not infer exact scheduler queue latency from these timestamps.

## Exercises

1. Compare single and default: why is the same-node workload serialized?
2. Compare default and reentrant: find overlapping START/END intervals.
3. In split, verify capture and exposure never overlap, while image processing
   may overlap either. Explain why two groups need not imply two fixed threads.
4. Change the simulated capture duration and repeat. The one-second period is
   chosen to avoid sustained overload in the default experiment.

The logging mutex protects console output; the atomic counter protects shared
statistics. Callback groups are not a general substitute for either.
This example is not a real-time benchmark or safety controller.

License declaration: Apache-2.0; maintainer address is a placeholder.
