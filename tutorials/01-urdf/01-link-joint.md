# URDF 01 — Link 与 Joint

URDF 是 Unified Robot Description Format，以 XML 描述机器人结构。Link 是刚体，Joint 定义父子 Link 的连接和相对运动。类似设备装配树，而非线程或进程。

```xml
<robot name="demo">
  <link name="base_link"/>
  <link name="link1"/>
  <joint name="joint1" type="fixed">
    <parent link="base_link"/>
    <child link="link1"/>
  </joint>
</robot>
```

fixed 关节没有运动自由度。URDF Link 形成一棵树，关节连接父子节点。

## 实验
在 URDF Studio 中输入以上 XML，再添加 visual。没有 visual 的 Link 不一定能看到几何体。

## 自测
Link 是刚体还是连接？fixed 能否旋转？答案：刚体；不能。
