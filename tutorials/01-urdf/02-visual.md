# URDF 02 — Visual、Collision、Inertial

Visual 描述外观，Collision 描述碰撞检测几何，Inertial 描述质量、质心与惯性。三者用途不同。Collision 通常简化以降低计算成本。

```xml
<link name="base_link">
  <visual>
    <geometry><box size="0.3 0.3 0.1"/></geometry>
    <material name="blue"><color rgba="0.2 0.4 0.8 1"/></material>
  </visual>
</link>
```

常见几何：box（三轴尺寸）、cylinder（radius、length，默认沿局部 Z）、sphere（radius）、mesh（外部模型）。长度单位为米。

## 实验
修改 box 尺寸和颜色，再换 cylinder/sphere。Studio 支持基本几何，不支持 mesh 或实际碰撞/动力学。

## 自测
为什么碰撞模型通常比视觉模型简单？降低碰撞检测计算成本。
