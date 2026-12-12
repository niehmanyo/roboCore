# URDF Studio — 浏览器建模实验

打开根目录 index.html。编辑 XML，停止输入约 350ms 后更新，或手动应用。非法输入保留上一有效模型。支持等轴测、XZ、XY、YZ 视图、关节滑块和导出。

实验一：将 cylinder length 从 0.4 改为 0.55，观察视觉长度变化；实验二：将 joint2 origin 从 0 0 0.4 改为 0 0 0.55，观察装配位置变化；实验三：改变 axis 并拖动滑块。

默认双关节模型绕局部 Y 轴旋转，末端 x=0.4 sin(q1)+0.3 sin(q1+q2)，z=0.1+0.4 cos(q1)+0.3 cos(q1+q2)，y=0，零位 z=0.8m。上方演示与 Studio 独立。

导出不会覆盖仓库 URDF。真实 ROS2 链路为 joint_state_publisher_gui → /joint_states → robot_state_publisher → TF → RViz2。浏览器 SVG 投影不等于 RViz 或物理仿真。
