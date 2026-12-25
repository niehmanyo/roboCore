# RoboCore 系统架构

基线为 [Spatial 接入主干](https://github.com/niehmanyo/roboCore/pull/9)。查进度看 [STATUS](STATUS.md)，找具体文件看 [INDEX](INDEX.md)，后续工作见 [ROADMAP](ROADMAP.md)。

## 当前运行边界

| 入口 | 数据从哪里来 | 谁处理 | 输出在哪里 |
|---|---|---|---|
| [Web 实验台](../web/README.md) | 滑块、可编辑 XML | 浏览器 JS | 正运动学结果、SVG、导出文件 |
| [Spatial](../web/spatial/README.md) | 本地函数、合成 PCB 样张 | 浏览器 JS 与 Three.js | 五个页面、本地文本报告 |
| [Description](../ros2_ws/src/robocore_description/README.md) | 安装后的 URDF 与 GUI 关节状态 | ROS 2 发布器 | TF 与 RViz |
| [Monitor](../ros2_ws/src/robocore_monitor/README.md) | 节点内温度变量 | 定时回调 | 模拟温度日志 |
| [Executor Lab](../ros2_ws/src/robocore_executor_lab/README.md) | 三个定时器 | 所选执行器与回调组 | 时间、线程和活动数日志 |
| [Camera Pipeline](../ros2_ws/src/robocore_camera_pipeline/README.md) | MockCamera RGB8 | 两个独立进程 | 图像话题与双端统计 |

这些入口可分别运行。Spatial 的机械臂由几何体构造，关节角是界面示例值。它没有加载 Description 的 URDF，也没有订阅相机。修改 ROS 2 参数不会改变网页里的曲线。浏览器中的 AI 回复由本地规则生成。

## 相机数据路径

```mermaid
flowchart TD
  subgraph P["进程 camera_driver"]
    A["独立线程定时采集"] --> B["Image 接管像素缓冲区"]
    B --> C["publish"]
    C --> D["返回后计数"]
  end
  C --> E["/camera/image 经 RMW 与 DDS 传递"]
  subgraph V["进程 vision_processor"]
    E --> F["单线程 Executor 取样"]
    F --> G["记录回调开始时的图像年龄"]
    G --> H["模拟算法休眠"]
    H --> I["完成计数与窗口汇总"]
  end
```

- **所有权**　CameraNode 管理设备与采集线程。移动像素向量减少该步骤的复制，跨进程路径仍可能分配与复制。
- **时钟**　采集节拍使用 steady clock。图像年龄使用 ROS 时钟，起点在 grab 前。比较两端时间前要确认时钟可比。处理完成率使用实际统计时长。
- **阻塞**　publish 在采集线程执行。退出时先通知线程再 join，最后关闭设备。在途调用可能拖慢退出。订阅端算法和统计定时器共用一个执行线程，慢回调也可能推迟日志。
- **观测限制**　发布返回率、业务完成率与图像年龄分别回答不同问题。缺少逐帧标识和分段计数，不能由频率差推导精确丢帧率。

## 定位示例

| 问题 | 最短检查路径 |
|---|---|
| 网页图像年龄不变 | 核对模拟暂停状态，再查 [ui.js](../web/spatial/ui.js) 的 rate、refresh 和历史 age |
| 实验无图像回调 | 确认两个进程、Domain、话题及端点实际 QoS，再查 [vision_node.cpp](../ros2_ws/src/robocore_camera_pipeline/src/vision_node.cpp) |
| 退出卡住 | 查 [camera_node.cpp](../ros2_ws/src/robocore_camera_pipeline/src/camera_node.cpp) 的 stop、等待谓词、grab 与 publish，结合线程栈区分等待位置 |
| URDF 已改但显示未变 | 核对修改的是浏览器 XML 还是 ROS 2 模型，并检查启动时读取的安装路径 |

## 目标架构（规划）

```mermaid
flowchart TD
  A["C++ 设备运行时"] --> B["带时间与来源的观测记录"]
  B --> C["只读查询接口"]
  C --> D["Spatial 实测视图"]
  C --> E["上下文筛选与证据引用"]
  E --> F["诊断助手"]
  F --> G["可复核的假设与实验建议"]
  G --> D
```

首个集成目标是复盘图像积压。先支持离线样本，再考虑在线桥接。页面须明确区分模拟、回放和在线来源，并显示采样时间。数据断流时保留最后有效时间并标记过期。第一阶段诊断接口只读，不提供模型直连设备的控制通路。接口字段、协议和推理服务尚未确定。
