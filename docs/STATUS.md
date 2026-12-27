# RoboCore · 工程状态

记录日期 2026-12-26。Spatial 接入前的主干基线为 [6ae20a3](https://github.com/niehmanyo/roboCore/commit/6ae20a37ce95e8f6527d06c1c27ac07a821ad06e)。后续接手请核对当前分支与基线差异。

## 当前重点

Phase 0.1 覆盖 [项目首页](../README.md)、[协作规则](../AGENTS.md)、[任务索引](INDEX.md) 和本快照。下一项工程文档工作是梳理实际架构、目标架构及模块边界。统一 Runtime、AI Agent 和智能诊断尚未实现。

## 代码与验证证据

| 范围 | 基线状态 | 验证边界 |
|---|---|---|
| [Ultron 0.5](../Ultron/README.md) | 独立智能家居模拟与本地模型评测，未接入 ROS 2 | 2026-12-27 在 Linux / Python 3.12.16 下从 Ultron 目录运行 `python3 -m unittest discover -s tests`，20 项通过。M4 实测待完成，见[评测指南](../Ultron/docs/BENCHMARK.md) |
| [Spatial](../web/spatial/README.md) | 五页浏览器模拟工站，独立于原 Web 实验台 | 规则问答与模拟指标，未接入 ROS 2 或真实 AI 服务 |
| Camera V1.0 | [PR #6](https://github.com/niehmanyo/roboCore/pull/6) 已合并 | [Day 3](../tutorials/05-runtime/day03-qos.md) 记录了历史 Docker 基线。约 3.80 ms 为 9 个窗口均值的算术平均，截止回调开始，未测 P99 |
| Camera V1.1 | [PR #7](https://github.com/niehmanyo/roboCore/pull/7) 已合并，包含独立 QoS 配置和 Day 2–3 资料 | 仓库尚未记录该版在目标容器的构建、测试及对照实测结果 |
| Monitor、Executor Lab | 示例已在主分支 | 本快照未复核运行结果 |
| Web、Description | 实验台与模型已在主分支 | 运动学有历史测试记录，浏览器渲染和 RViz 验收待确认 |

## 接续 Day 3

1. 按 [相机包说明](../ros2_ws/src/robocore_camera_pipeline/README.md) 在 Humble 容器构建并运行 CTest，确认执行了 `mock_camera_test`。记录提交、RMW 和启动参数。
2. 固定发布端 30 FPS、RELIABLE、Depth 10。订阅端 RELIABLE、100 ms，依次测试 Depth 10 和 1。每组保留至少 10 秒稳定的双端日志，比较发布返回率、完成率和图像年龄。
3. 发布端改用 BEST_EFFORT，订阅端先用 RELIABLE 再用 BEST_EFFORT。记录端点配置与收帧情况，归档结论后再进入 Day 4。

维护时只保留当前阻塞项、下一步和证据链接。遇到旧记录与新提交不一致，按版本区分，保留历史测量的原始条件。
