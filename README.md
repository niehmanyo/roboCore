# RoboCore Starter V0.4 — Azure 机械臂实验室

一个面向 C++ / Linux 工程师的机器人系统软件入门项目。当前是双自由度平面机械臂，后续可扩展到 RoboCore 六自由度平台。

新版 Azure 界面：浅蓝与蓝白配色、柔和圆角卡片、中文操作提示、可折叠开发者数据、末端轨迹和响应式布局。轨迹为最近 120 个采样点的运动学演示，不代表规划路径。

## 1. Mac / Windows：立即体验（无需 ROS2）

解压后双击 `index.html`，用浏览器打开。无需网络、npm 或服务器。也可以在项目根目录执行：

```bash
python3 -m http.server 8000
```

访问 http://localhost:8000 。拖动两个关节滑块，观察末端坐标和模拟 Joint State，点击自动演示体验连续运动。

## 2. Ubuntu 22.04 + ROS2 Humble：真实 ROS2 可视化（可选）

以下步骤假设已经安装 ROS2 Humble，且 Linux 有可用的图形桌面。Mac 浏览器演示不依赖这些步骤。远程 Docker/云服务器需要另外配置图形转发或远程桌面，本项目不包含该配置。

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

在 joint_state_publisher_gui 中拖动滑块，RViz2 应显示模型运动。另开终端执行：

```bash
source /opt/ros/humble/setup.bash
ros2 topic echo /joint_states
ros2 run tf2_ros tf2_echo base_link tool0
```

若缺少 tf2_echo，安装 `ros-humble-tf2-ros`。RViz2 固定坐标系为 `base_link`。

## 3. 项目结构

```text
RoboCore-Starter/
├── index.html                 # 浏览器交互页面
├── web/
│   ├── hud.css                # Azure 蓝白界面样式
│   ├── app.js                 # UI / 模拟状态
│   ├── kinematics.js          # 正运动学计算
│   └── test.js                # 单元测试
└── ros2_ws/src/robocore_description/
    ├── urdf/arm.urdf           # ROS2 机器人模型
    ├── launch/display.launch.py
    ├── rviz/arm.rviz
    ├── CMakeLists.txt
    └── package.xml
```

## 4. 原理

两个 revolute joint 均绕局部 Y 轴旋转；底座高度 0.1m，连杆长度分别为 0.4m 和 0.3m。q1、q2 使用弧度。

- x = 0.4 sin(q1) + 0.3 sin(q1 + q2)
- y = 0
- z = 0.1 + 0.4 cos(q1) + 0.3 cos(q1 + q2)

零位末端为 (0, 0, 0.8)。浏览器与 URDF 采用相同初始参数，但浏览器不会自动解析 URDF；修改尺寸后需要同步修改 JS 和页面绘图比例。

真实 ROS2 链路：joint_state_publisher_gui → /joint_states → robot_state_publisher（结合 URDF）→ TF → RViz2。

## 5. 练习

1. q1=30°，q2=-30°，观察第二根连杆的全局方向。
2. 修改 URDF 的 visual origin，比较外观与 TF 的差异。
3. 修改 joint origin，观察下游坐标系。
4. 为下一根连杆设计不同的旋转轴，逐步扩展到 6 DOF。

如已安装 Node.js，运行 `node web/test.js` 进行四组正运动学测试。

## 6. 上传 GitHub

先在 GitHub 创建空仓库 `RoboCore-Starter`（不初始化 README），然后在解压后的项目根目录运行：

```bash
git init
git add .
git commit -m "Initial RoboCore Starter"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/RoboCore-Starter.git
git push -u origin main
```

替换 YOUR_USERNAME；如 Git 要求身份配置或登录，按提示完成。也可以在仓库 Settings → Pages 中选择 main / root 发布浏览器页面。

## 7. 范围与验证

本项目仅用于运动学教学，不包含真实电机控制、碰撞模型、惯性参数、Gazebo、ros2_control 或 MoveIt2。浏览器不连接 ROS2，显示的是模拟关节状态。正运动学单元测试已通过；本版未进行真实浏览器渲染验收；ROS2/RViz2 运行尚未验收。未指定开源许可证；公开发布前可自行选择许可证并更新 package.xml 中的维护者信息和许可证字段。

## V0.5 — Azure URDF Studio

双击 `index.html`，在原双关节演示下方找到 **URDF 实时建模**。左侧修改 XML，停止输入约 350 ms 后右侧刷新；也可关闭实时更新并点击应用。错误会提示并保留上次有效模型。可切换等轴测、XZ、XY、YZ 视图，拖动根据当前 URDF 自动生成的关节滑块，导出 `arm.urdf`。导出不会自动覆盖仓库文件，如需 ROS2 使用，请手动替换 `ros2_ws/src/robocore_description/urdf/arm.urdf`。

尝试将 `length="0.4"` 改为 `length="0.55"`，观察视觉连杆变长但下游关节不移动；再将 joint2 的 `xyz="0 0 0.4"` 改为 `xyz="0 0 0.55"`，观察装配位置改变。

支持 box、cylinder、sphere，visual origin、joint origin（xyz/rpy）、RGBA、fixed/revolute/continuous/prismatic、树形 Link 结构。连续关节滑块教学范围为 ±π。预览为 SVG 三维几何投影，并非物理仿真或 RViz2；不支持 mesh、Xacro、mimic、动力学、碰撞或完整 URDF 规范验证。上方原双关节实验保持独立，不受编辑器修改影响。刷新页面恢复默认 XML，请及时导出。
