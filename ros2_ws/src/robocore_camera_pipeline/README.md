# RoboCore Camera Pipeline V1.1

## 维护入口

| 从问题进入 | 需要保留的语义 |
|---|---|
| [设备抽象](include/robocore_camera_pipeline/camera.hpp) · [测试](test/mock_camera_test.cpp) | 设备单所有者，接口不依赖 ROS。Mock 测试只覆盖模拟设备 |
| [采集线程](src/camera_node.cpp) | 先打开，再启动线程。停止时更新运行标志、通知、join、关闭设备。错过周期后跳过补发 |
| [订阅和统计](src/vision_node.cpp) | 休眠前取图像年龄，休眠后计完成数。定时器也受慢回调影响 |
| [端点配置](include/robocore_camera_pipeline/qos.hpp) | KEEP_LAST 深度 1–100，可靠性为 reliable 或 best_effort。修改需重启相应端点 |

[全链路与时钟](../../../docs/ARCHITECTURE.md) · [Day 3 预测与历史基线](../../../tutorials/05-runtime/day03-qos.md) · [构建目标](CMakeLists.txt)

ROS2 Humble / C++17. A simulated industrial RGB8 camera source, dedicated capture thread, DDS publisher and deliberately slow subscriber. This is a baseline for later QoS, executor, buffer-pool and zero-copy experiments, not a production driver.

## Architecture

- `camera.hpp`: `ICamera`, `MockCamera`, `Frame`; no ROS dependency. Single-owner interface with open/grab/close.
- `camera_node.cpp`: owns camera, publisher, capture thread, stop/join and stats timer. Capture schedule uses steady clock, skips missed releases.
- `vision_node.cpp`: single-threaded executor subscriber, simulates algorithm with sleep, reports completed rate and mean capture-start to callback-start latency.
- `test/mock_camera_test.cpp`: camera lifecycle, frame sizes, pattern, re-open, invalid dimensions.
- Topic `/camera/image`, `sensor_msgs/msg/Image`, configurable KeepLast depth and reliability on each endpoint independently (defaults: reliable, depth 10).

## Build (inside existing robocore-dev container)

```bash
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
colcon build --packages-select robocore_camera_pipeline
ctest --test-dir build/robocore_camera_pipeline --output-on-failure
source install/setup.bash
```

If sensor_msgs is absent, install ros-humble-sensor-msgs; if colcon is missing, install python3-colcon-common-extensions (apt-get update first; use sudo if not root).

## Run

Use two Mac terminal tabs, each entering the SAME container with `docker exec -it robocore-dev bash`. Stop old lab nodes if still running. In each container shell:

```bash
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
source install/setup.bash
export ROS_DOMAIN_ID=10
```

A:
```bash
ros2 run robocore_camera_pipeline camera_driver
```

B:
```bash
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=10
```

Default 640x480 RGB8, requested 30 FPS; nominal pixel payload 27,648,000 bytes/s. Parameters are read at startup only; restart the respective process to change effective QoS. `qos_depth` accepts 1..100 (a lab guardrail), and `qos_reliability` accepts `reliable` or `best_effort`. Record actual logs. Stop B with Ctrl+C and restart:
```bash
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=100
```

Compare rates and latency with identical publisher settings. The 100ms consumer's ideal capacity is at most about 10 callbacks/s; actual throughput and writer backpressure depend on the middleware. Do not assume exact drops from rate differences alone. Optional: restart A at 1080p using `--ros-args -p width:=1920 -p height:=1080 -p fps:=30` after confirming basic operation and available resources.

## Interpretation and limitations

- Publisher reports successful returns from publish(), not confirmed delivery. Subscriber reports completed callbacks. Mean latency uses header time at capture start and the receiver ROS clock at callback start; same clock domain required. This excludes algorithm processing. No P99, exact loss or CPU/memory instrumentation yet.
- Reliable QoS does not guarantee every callback will run; bounded histories may discard samples and publish may block. Single callback executor is deliberately occupied by simulated processing; stats timer can be delayed, hence use actual elapsed interval.
- V1 allocates pixels per frame. Moving vector into the ROS message avoids one deep copy with compatible allocators; does not imply zero-copy DDS delivery.
- Capture stop flag and thread join precede close; blocking publish may delay shutdown. No hard-real-time guarantee or automatic recovery. MockCamera is a single-owner model, not an independently thread-safe device class.
- Current validation: standalone C++17 mock camera test passed. V1.0 built and ran in the user's Humble container: nominal 30 FPS at both endpoints; nine supplied latency-window means average approximately 3.80 ms (not P99 or per-frame measurement). V1.1 ROS2 build/run and controlled comparison pending.

## Interview follow-ups

Why abstract ICamera rather than directly depend on MockCamera? Why join before closing the camera? What occurs if the producer runs 30 FPS and the consumer takes 100ms? Why is move not zero-copy end-to-end? Which metrics would you add for actual loss and P99 latency?

## V1.1 controlled QoS comparison

Keep camera A (publisher) running with defaults, or explicitly:

```bash
ros2 run robocore_camera_pipeline camera_driver --ros-args -p qos_depth:=10 -p qos_reliability:=reliable
```

Restart only B between cases; record A and B for at least 10 seconds after discovery.

| Case | processing_ms | reader depth | reader reliability | Hypothesis |
|---|---:|---:|---|---|
| Baseline | 10 | 10 | reliable | Around 30 FPS if resources permit |
| Slow | 100 | 10 | reliable | At most around 10 completed FPS; possible backlog |
| Latest-oriented | 100 | 1 | reliable | Similar callback capacity, likely lower age at callback start |
| Best effort | 100 | 1 | best_effort | Compatible with reliable writer; actual effect depends on RMW |

```bash
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=100 -p qos_depth:=10 -p qos_reliability:=reliable
# Stop B before next run.
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=100 -p qos_depth:=1 -p qos_reliability:=reliable
```

Compatibility follow-up: stop both nodes, restart A with best_effort, and B with reliable. No data is expected from that writer to that reader. Restart B with best_effort to restore compatibility. Use `ros2 topic info /camera/image -v` to inspect endpoints. Reliable ACK is a middleware-level event, not proof of application processing. KEEP_LAST is a history policy, not a cancellation of an already executing callback or a guarantee of freshest capture timestamp. No measured V1.1 results yet.

## Day 3 timed comparison

Stop existing camera nodes first. After building, run this block in a separate Bash shell inside robocore-dev. Logs stay in the printed directory inside the container. Exit 124 from timeout is expected for each reader. Check actual samples and endpoint startup logs before accepting a run.

```bash
# BEGIN DAY3
set -eo pipefail
source /opt/ros/humble/setup.bash
cd /workspace/RoboCore/ros2_ws
source install/setup.bash
export ROS_DOMAIN_ID=10
out=$(mktemp -d /tmp/robocore-qos.XXXXXX)
echo "$out"
bin=$(ros2 pkg prefix robocore_camera_pipeline)/lib/robocore_camera_pipeline
"$bin/camera_driver" --ros-args -p fps:=30 -p qos_depth:=10 -p qos_reliability:=reliable >"$out/writer.log" 2>&1 &
writer=$!
trap 'kill -TERM "$writer" 2>/dev/null || true; wait "$writer" || true' EXIT
for d in 10 1; do
  echo "Depth=$d"
  rc=0
  timeout -k 5s -s INT 20s "$bin/vision_processor" --ros-args -p processing_ms:=100 -p qos_depth:="$d" -p qos_reliability:=reliable >"$out/reader-$d.log" 2>&1 || rc=$?
  cat "$out/reader-$d.log"
  tail -n 16 "$out/writer.log"
  kill -0 "$writer"
  test "$rc" = 124
done
# END DAY3
```

Compare at least ten stable seconds per reader after discovery. Align writer timestamps with reader windows. Exclude empty windows. Weight window ages by completed frame count. The age is sampled before sleep and the count increments after sleep. Check publish return rate separately.

Interview prompt: If the reported age drops while completed FPS stays flat, what changed? Which extra timestamps or counters would distinguish backpressure from history eviction?

Validation pending in Humble Docker. Record the RMW, build and test results, startup QoS, stable rates and ages with the run.
