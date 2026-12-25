# robocore_description · 模型显示

[arm.urdf](urdf/arm.urdf) 定义 base_link、link1、link2 和 tool0。joint1 与 joint2 都绕 +Y 旋转，tool_fixed 固定末端。这里没有控制器或硬件驱动。

[构建配置](CMakeLists.txt) 安装 urdf、launch 和 rviz 目录。[启动文件](launch/display.launch.py) 从安装目录读取模型，将 robot_description 传给 robot_state_publisher，同时启动 joint_state_publisher_gui 和使用 [arm.rviz](rviz/arm.rviz) 的 RViz2。

## 构建与验收

在有图形显示的 Humble 环境按 [根说明](../../../README.md) 安装工具，从仓库根目录执行。

```bash
source /opt/ros/humble/setup.bash
cd ros2_ws
check_urdf src/robocore_description/urdf/arm.urdf
colcon build --packages-select robocore_description --symlink-install
source install/setup.bash
ros2 launch robocore_description display.launch.py
```

确认固定坐标系为 base_link，依次移动两个滑块，观察相应连杆和末端。显示无变化时先检查 `ros2 pkg prefix robocore_description` 是否指向本工作区。无图形环境时可以单独验证 URDF 和构建，另记未执行的 RViz 验收。

[网页实验台](../../../web/README.md) 的 XML 和 [Spatial](../../../web/spatial/README.md) 的模型独立维护。
