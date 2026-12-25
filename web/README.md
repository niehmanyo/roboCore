# Web 实验台 · 双关节与 URDF Studio

从仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 [根页面](http://127.0.0.1:8000/)。[Spatial](spatial/README.md) 是独立应用，使用另一套模型和模拟数据。

## 代码与边界

| 入口 | 职责 |
|---|---|
| [页面](../index.html) · [样式](hud.css) | 实验台 DOM、SVG、控件 |
| [交互](app.js) · [正运动学](kinematics.js) | 滑块角度转弧度，计算末端坐标，保留最近的采样轨迹 |
| [初始模型](urdf-default.js) · [Studio](studio.js) | 解析编辑区 XML，生成投影与关节控件，导出文件 |

正运动学采用米和弧度，绕 +Y 轴正转使 +Z 转向 +X。固定双关节示例与 Studio 中用户编辑的模型分开处理。导出不会改写 [ROS 2 模型](../ros2_ws/src/robocore_description/urdf/arm.urdf)。

## 验证

在仓库根目录运行 `node web/test.js` 查看 [四组运动学断言](test.js)。另外手动验证双关节零位为 (0, 0, 0.8) m，修改 Studio 中的 XML 后检查预览与导出。采样轨迹不代表规划路径。此处不进行碰撞或动力学仿真。
