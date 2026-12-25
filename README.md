# RoboCore

RoboCore 是面向 C++ / Linux 工程师的机器人系统软件实验平台。你可以从模拟相机出发，观察图像如何跨进程传递，测量慢回调对吞吐量和图像新鲜度的影响。

![ROS 2](https://img.shields.io/badge/ROS_2-Humble-blue)
![Ubuntu](https://img.shields.io/badge/Ubuntu-22.04-orange)
![C++](https://img.shields.io/badge/C%2B%2B-17-blue)
![Status](https://img.shields.io/badge/status-experimental-yellow)

**首次访问** · [系统架构](docs/ARCHITECTURE.md) · [路线图](docs/ROADMAP.md) · [按任务找代码](docs/INDEX.md) · [查看验证进度](docs/STATUS.md) · [AI 协作入口](AGENTS.md) · [学习课程](tutorials/README.md)

## RoboCore Spatial · 机器人视觉工站

![Spatial 工站总览，中央为可旋转机械臂，右侧显示 PCB 检测任务和图像积压告警](docs/images/spatial-1.jpg)

在浏览器中体验一次图像积压排查。拖动机械臂旋转视角，用滚轮缩放，点击关节查看透视结构。打开视觉中心检查检测框，再向 AI 助手询问「为什么画面有延迟？」，最后在诊断页回放事件并导出报告。

**本地体验**　克隆仓库后在根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 [Spatial 工站](http://127.0.0.1:8000/web/spatial/)。无需 npm、API Key 或 ROS 2。点击顶部「模拟模式」可切换正常和积压两种场景。

| 设备详情 · 关节透视 | 视觉中心 · 模拟帧与标注 |
|---|---|
| ![J3 关节参数与实体透视切换](docs/images/spatial-2.jpg) | ![PCB 样张和两个目标的标注](docs/images/spatial-3.jpg) |
| **AI 助手 · 本地规则问答** | **诊断中心 · 事件回放** |
| ![根据模拟工况对比采集与处理频率](docs/images/spatial-4.jpg) | ![图像年龄趋势和回放时间轴](docs/images/spatial-5.jpg) |

以上是浏览器运行截图。页面使用合成样张、模拟指标与本地规则，不连接设备或大模型。截图中的性能数据不能作为 ROS 2 实测结果。[操作指南与源码入口](web/spatial/README.md)

## 从一个可复现的问题开始

相机目标频率为 30 FPS，单线程视觉回调每帧休眠 100 ms。把订阅端的历史深度从 10 调到 1，完成帧率和图像年龄会怎样变化？

```mermaid
flowchart TD
    A[MockCamera] --> B[独立采集线程]
    B --> C[camera_driver 发布 Image]
    C --> D["ROS 2 / DDS · /camera/image"]
    D --> E[vision_processor 单线程回调]
    E --> F[统计处理完成率和回调开始时的图像年龄]
```

### 快速运行相机实验

在安装了 ROS 2 Humble、colcon、rclcpp 和 sensor_msgs 的 Ubuntu 22.04 环境中，从仓库根目录执行。macOS 用户先看 [Docker 环境搭建](tutorials/02-environment/01-docker-ros2.md)。

```bash
source /opt/ros/humble/setup.bash
cd ros2_ws
colcon build --packages-select robocore_camera_pipeline --cmake-args -DBUILD_TESTING=ON
ctest --test-dir build/robocore_camera_pipeline --output-on-failure
source install/setup.bash
ros2 run robocore_camera_pipeline camera_driver
```

在同一环境的第二个终端从仓库根目录执行，保持两个终端的 `ROS_DOMAIN_ID` 一致。

```bash
source /opt/ros/humble/setup.bash
source ros2_ws/install/setup.bash
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=100 -p qos_depth:=10
```

保持发布端运行，停止订阅端后改用 `qos_depth:=1` 重启。对比两组稳定日志。发布端记录发布调用返回次数，订阅端记录处理完成率和采集开始至回调开始的平均延迟。详见 [完整对照实验](ros2_ws/src/robocore_camera_pipeline/README.md) 和 [QoS 原理](tutorials/05-runtime/day03-qos.md)。

## 模块导航

| 入口 | 用途 |
|---|---|
| [Spatial](web/spatial/README.md) | 三维机械臂交互、模拟检测与排障演示 |
| [Camera Pipeline](ros2_ws/src/robocore_camera_pipeline/README.md) | 模拟 RGB8 图像、独立采集、发布与订阅 |
| [Executor Lab](ros2_ws/src/robocore_executor_lab/README.md) | 比较 Executor 与 Callback Group 的调度行为 |
| [Motor Monitor](ros2_ws/src/robocore_monitor/README.md) | 用模拟温度学习 Node 和 Timer |
| [Description](ros2_ws/src/robocore_description/README.md) | 机械臂 URDF、启动文件与 RViz 配置 |
| [Web 实验台](web/README.md) | 双关节正运动学、轨迹采样和 URDF Studio |

## 建模与可视化

### Browser (macOS / Windows / Linux)

```bash
git clone https://github.com/niehmanyo/roboCore.git
cd roboCore
python3 -m http.server 8000
```

打开 http://localhost:8000，或直接双击 index.html，无需 npm 或 ROS 2。URDF Studio 的导出文件不会自动覆盖 ROS 2 模型，刷新页面恢复默认 XML。

### ROS 2 模型显示（从仓库根目录运行）

macOS 用户请先阅读 [Docker 环境搭建](tutorials/02-environment/01-docker-ros2.md)。以下命令在 Ubuntu 中运行；root 容器中省略 sudo。

```bash
source /opt/ros/humble/setup.bash
sudo apt update
sudo apt install ros-humble-robot-state-publisher ros-humble-joint-state-publisher-gui ros-humble-rviz2 python3-colcon-common-extensions liburdfdom-tools
cd ros2_ws
check_urdf src/robocore_description/urdf/arm.urdf
colcon build --packages-select robocore_description --symlink-install
source install/setup.bash
ros2 launch robocore_description display.launch.py
```

RViz2 需要可用的 Linux 图形环境；macOS Docker 的显示转发未包含在本项目中。固定坐标系为 base_link。

浏览器和 ROS 2 独立运行。浏览器轨迹显示最近 120 个采样点。URDF Studio 使用 SVG 投影，暂不支持 mesh、Xacro、mimic、完整校验、碰撞和动力学。安装 Node.js 后可在仓库根目录运行 `node web/test.js` 检查运动学。

## 发展方向与参与方式

长期目标是构建 AI 原生机器人运行时与诊断平台。现阶段由独立实验组成。后续计划加入运行指标、故障注入和基于证据的 AI 诊断，先验证能否解释一次图像积压，再扩展到具身任务。

欢迎通过独立分支向 `master` 提交 PR。请说明变更原因、验证结果与未覆盖项，遵守 [协作规则](AGENTS.md)。

## License

仓库目前未明确采用统一开源许可证。公开可读不等于已获得开源授权。维护者需决定许可证并核对各 package.xml 声明。本文不擅自添加 LICENSE。

## Disclaimer

实验仅用于学习，不提供真实设备安全控制、硬实时或生产部署保证。
