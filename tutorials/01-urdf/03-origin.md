# URDF 03 — Origin 与坐标系

origin 的 xyz 是平移（米），rpy 是 roll/pitch/yaw（弧度）。Visual origin 改变几何相对于 Link 坐标系的放置；Joint origin 描述零位下子关节坐标系相对于父 Link 的变换。

```xml
<visual>
  <origin xyz="0 0 0.2" rpy="0 0 0"/>
  <geometry><cylinder radius="0.04" length="0.4"/></geometry>
</visual>
```

圆柱中心上移 0.2m，使其从 Link 原点延伸到 0.4m。改变 visual origin 不会移动 Link 坐标系。改变 joint origin 则影响下游装配关系。

## 实验
分别修改 visual origin 和 joint origin，对比几何及下游关节位置。

## 自测
rpy 单位是什么？visual origin 会移动 Link 坐标系吗？答案：弧度；不会。
