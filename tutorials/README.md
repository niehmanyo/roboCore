# RoboCore 教学课程

面向有 C++ / Linux / 工业设备软件经验的学习者。每次只学习一个概念：先理解为什么，再理解实现，再动手验证。以下是已讲课程的整理版，而非逐字聊天记录；示例与测验按原教学顺序归档。理论讲解不等于实验验收。

## 01 — URDF
1. [Link 与 Joint](01-urdf/01-link-joint.md)
2. [Visual、Collision、Inertial](01-urdf/02-visual.md)
3. [Origin 与坐标系](01-urdf/03-origin.md)
4. [Revolute、Axis 与 Limit](01-urdf/04-revolute.md)
5. [URDF Studio 实验](01-urdf/05-studio.md)

## 02 — 开发环境
1. [Docker、Ubuntu 与 ROS2 Humble](02-environment/01-docker-ros2.md)
2. [Docker 命令与生命周期](02-environment/02-docker-basics.md)
3. [GitHub CLI 与 CLion](02-environment/03-clion-git.md)

## 03 — ROS2 基础
1. [Workspace、Package 与 MotorMonitor](03-ros2/01-node.md)
2. [Topic、Publisher、Subscriber 与 DDS](03-ros2/02-topic.md)

## 04 — 并发与调度
1. [Node、Process、Thread](04-executor/01-node-thread.md)
2. [Executor、Wait Set 与 spin](04-executor/02-executor.md)
3. [Single/MultiThreadedExecutor](04-executor/03-multithread.md)
4. [Callback Group 与 Mutex](04-executor/04-callback-group.md)
5. [Callback Group 强化](04-executor/05-reinforcement.md)
6. [Executor Lab](04-executor/06-lab.md)

## 05 — ROS2 系统软件与社招冲刺
- [21 天路线与课程索引](05-runtime/README.md)
- [Day 01：ROS2 架构与消息发布](05-runtime/day01-architecture.md)
- [Day 01：源码实战与面试考核](05-runtime/day01-lab.md)

## 后续（待讲）
QoS、Service/Action、TF2、六自由度机械臂、ros2_control、MoveIt2、Gazebo。未讲课程不伪装成已完成。

## 课程维护
新增课程时按模块编号添加 Markdown，并同步更新本索引。实际实验结果以运行日志为准，不将模拟输出当作测量数据。
