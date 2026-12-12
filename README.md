# RoboCore

面向 C++ / Linux 系统软件工程师的机器人开发与学习平台，结合 ROS 2、URDF、运动学及工业设备软件并发设计。

![ROS 2](https://img.shields.io/badge/ROS_2-Humble-blue)
![Ubuntu](https://img.shields.io/badge/Ubuntu-22.04-orange)
![C++](https://img.shields.io/badge/C%2B%2B-17-blue)
![Status](https://img.shields.io/badge/status-experimental-yellow)

## Overview

RoboCore 从双自由度机械臂和浏览器建模实验出发，逐步探索六自由度机械臂、机器人通信、任务调度、硬件抽象与仿真。适合有 C++、Linux 或工业设备开发背景的学习者。

### Features

- 蓝白色浏览器实验台：双关节控制、正运动学、末端采样轨迹。
- URDF Studio：编辑 XML、自动刷新几何预览、关节滑块、视图切换及 URDF 导出。
- ROS 2 Description Package：URDF、launch、RViz 配置。
- [系统化学习课程](tutorials/README.md)：从建模到通信、Executor 与 Callback Group，结合半导体设备软件案例。

当前浏览器与 ROS 2 独立运行；浏览器并非物理仿真。轨迹是最近 120 个采样点，不是规划路径。URDF Studio 使用 SVG 三维投影，暂不支持 mesh、Xacro、mimic、完整规范校验、碰撞及动力学。

## Quick start

### Browser (macOS / Windows / Linux)

```bash
git clone https://github.com/niehmanyo/roboCore.git
cd roboCore
python3 -m http.server 8000
```

打开 http://localhost:8000，或直接双击 index.html，无需 npm 或 ROS 2。URDF Studio 的导出文件不会自动覆盖 ROS 2 模型，刷新页面恢复默认 XML。

### ROS 2 (Ubuntu 22.04 / Humble)

macOS 用户请先阅读 [Docker 环境搭建](tutorials/02-environment/01-docker-ros2.md)。以下命令在 Ubuntu 中运行；root 容器中省略 sudo。

```bash
source /opt/ros/humble/setup.bash
sudo apt update
sudo apt install ros-humble-robot-state-publisher ros-humble-joint-state-publisher-gui ros-humble-rviz2 python3-colcon-common-extensions liburdfdom-tools
cd ros2_ws
check_urdf src/robocore_description/urdf/arm.urdf
colcon build --symlink-install
source install/setup.bash
ros2 launch robocore_description display.launch.py
```

RViz2 需要可用的 Linux 图形环境；macOS Docker 的显示转发未包含在本项目中。固定坐标系为 base_link。

## Repository layout

```text
.
├── index.html
├── web/                      # 浏览器交互与运动学
├── ros2_ws/src/
│   └── robocore_description/  # URDF、launch、RViz
└── tutorials/                # 课程、测验、实验指南
```

独立开发中的功能包见 [Motor Monitor PR #1](https://github.com/niehmanyo/roboCore/pull/1) 和 [Executor Lab PR #2](https://github.com/niehmanyo/roboCore/pull/2)。它们尚不属于本文所依据的 master 快照。

## Learning path

从 [课程索引](tutorials/README.md) 开始。每课包含原理、设备软件类比、代码或实验及复习题。

## Testing

```bash
node web/test.js
```

已有四组正运动学测试的历史通过记录；本次文档修改未重新执行测试。ROS 2/RViz2 实机及浏览器渲染验收仍待完成。

## Roadmap

- [x] 双自由度浏览器实验台与 URDF Studio
- [x] ROS 2 Description Package
- [ ] C++ Node 与 Executor Lab（独立 PR）
- [ ] Topic / QoS / Service / Action 工程实验
- [ ] 六自由度建模与 TF2
- [ ] ros2_control / Mock Hardware
- [ ] MoveIt2 / Gazebo 与图形环境验收

## Contributing

欢迎通过 issue 提出建议，并使用独立分支向 master 提交 PR。请附上变更原因、测试命令与结果；文档变更同步更新课程索引。不要提交 build、install、log 或凭证。

## License

仓库目前未明确采用统一开源许可证。公开可读不等于已获得开源授权；维护者需决定许可证并核对各 package.xml 声明。本文不擅自添加 LICENSE。

## Disclaimer

实验仅用于学习，不提供真实设备安全控制、硬实时或生产部署保证。
