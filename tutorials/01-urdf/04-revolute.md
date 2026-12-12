# URDF 04 — Revolute、Axis 与 Limit

Revolute 是有角度范围的旋转关节。URDF 是静态结构与约束描述，实际角度由运行时 joint state 提供。

```xml
<joint name="joint1" type="revolute">
  <parent link="base_link"/>
  <child link="link1"/>
  <origin xyz="0 0 0.1"/>
  <axis xyz="0 1 0"/>
  <limit lower="-1.5708" upper="1.5708" effort="10" velocity="1.0"/>
</joint>
```

axis 在关节局部坐标系定义旋转方向；lower/upper 为弧度，旋转关节 effort 为 N·m、velocity 为 rad/s。URDF 声明限制不等于控制器已执行安全限制。

## 实验
将 Y 轴改为 Z 轴，拖动关节滑块观察方向；比较 fixed、continuous、prismatic。后续深入轴与限制的控制器执行尚待学习。

## 自测
fixed 有几个自由度？revolute 的实际角度是否由 URDF 不断改写？答案：0；否。
