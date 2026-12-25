# RoboCore · 工程状态

记录日期 2026-12-26。架构核对基线为 [Spatial 合并提交 6eeac7d](https://github.com/niehmanyo/roboCore/commit/6eeac7ddddb3131afd1300ee57cab92ea25ca8c9)。后续接手请核对当前分支与基线差异。

## 当前重点

Phase 0.1 已合并。Phase 0.2 整理[架构](ARCHITECTURE.md)、[路线图](ROADMAP.md)与模块说明。评审后进入 0.3，优先建立相机实验报告与 PR 检查模板。统一 Runtime、AI Agent 和智能诊断尚未实现。

## 代码与验证证据

| 范围 | 基线状态 | 验证边界 |
|---|---|---|
| [Spatial](../web/spatial/README.md) | 五页浏览器模拟工站，独立于原 Web 实验台 | [PR #9](https://github.com/niehmanyo/roboCore/pull/9) 用 Chromium 软件 WebGL 验证五页导航及核心交互，未接入 ROS 2 或真实 AI 服务 |
| Camera V1.0 | [PR #6](https://github.com/niehmanyo/roboCore/pull/6) 已合并 | [Day 3](../tutorials/05-runtime/day03-qos.md) 记录了历史 Docker 基线。约 3.80 ms 为 9 个窗口均值的算术平均，截止回调开始，未测 P99 |
| Camera V1.1 | [PR #7](https://github.com/niehmanyo/roboCore/pull/7) 已合并，包含独立 QoS 配置和 Day 2–3 资料 | 仓库尚未记录该版在目标容器的构建、测试及对照实测结果 |
| Monitor、Executor Lab | 示例已在主分支 | 本快照未复核运行结果 |
| Web、Description | 实验台与模型已在主分支 | node web/test.js 四组通过，浏览器渲染和 RViz 验收待确认 |

## 接续 Day 3

1. 按 [相机包说明](../ros2_ws/src/robocore_camera_pipeline/README.md) 在 Humble 容器构建并运行 CTest，确认执行了 `mock_camera_test`。记录提交、RMW 和启动参数。
2. 固定发布端 30 FPS、RELIABLE、Depth 10。订阅端 RELIABLE、100 ms，依次测试 Depth 10 和 1。每组保留至少 10 秒稳定的双端日志，比较发布返回率、完成率和图像年龄。
3. 发布端改用 BEST_EFFORT，订阅端先用 RELIABLE 再用 BEST_EFFORT。记录端点配置与收帧情况，归档结论后再进入 Day 4。

维护时只保留当前阻塞项、下一步和证据链接。遇到旧记录与新提交不一致，按版本区分，保留历史测量的原始条件。
