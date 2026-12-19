# RoboCore Camera Pipeline V1.0

ROS2 Humble / C++17. A simulated industrial RGB8 camera source, dedicated capture thread, DDS publisher and deliberately slow subscriber. This is a baseline for later QoS, executor, buffer-pool and zero-copy experiments, not a production driver.

## Architecture

- `camera.hpp`: `ICamera`, `MockCamera`, `Frame`; no ROS dependency. Single-owner interface with open/grab/close.
- `camera_node.cpp`: owns camera, publisher, capture thread, stop/join and stats timer. Capture schedule uses steady clock, skips missed releases.
- `vision_node.cpp`: single-threaded executor subscriber, simulates algorithm with sleep, reports completed rate and mean capture-start to callback-start latency.
- `test/mock_camera_test.cpp`: camera lifecycle, frame sizes, pattern, re-open, invalid dimensions.
- Topic `/camera/image`, `sensor_msgs/msg/Image`, explicitly reliable QoS and KeepLast 10 on both publisher and subscriber.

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

Default 640x480 RGB8, requested 30 FPS; nominal pixel payload 27,648,000 bytes/s. Parameters are read at startup only. Record actual logs. Stop B with Ctrl+C and restart:
```bash
ros2 run robocore_camera_pipeline vision_processor --ros-args -p processing_ms:=100
```

Compare rates and latency with identical publisher settings. The 100ms consumer's ideal capacity is at most about 10 callbacks/s; actual throughput and writer backpressure depend on the middleware. Do not assume exact drops from rate differences alone. Optional: restart A at 1080p using `--ros-args -p width:=1920 -p height:=1080 -p fps:=30` after confirming basic operation and available resources.

## Interpretation and limitations

- Publisher reports successful returns from publish(), not confirmed delivery. Subscriber reports completed callbacks. Mean latency uses header time at capture start and the receiver ROS clock at callback start; same clock domain required. This excludes algorithm processing. No P99, exact loss or CPU/memory instrumentation yet.
- Reliable QoS does not guarantee every callback will run; bounded histories may discard samples and publish may block. Single callback executor is deliberately occupied by simulated processing; stats timer can be delayed, hence use actual elapsed interval.
- V1 allocates pixels per frame. Moving vector into the ROS message avoids one deep copy with compatible allocators; does not imply zero-copy DDS delivery.
- Capture stop flag and thread join precede close; blocking publish may delay shutdown. No hard-real-time guarantee or automatic recovery. MockCamera is a single-owner model, not an independently thread-safe device class.
- Current validation: standalone C++17 mock camera test passed. ROS2 build/run and measurements pending in Humble container.

## Interview follow-ups

Why abstract ICamera rather than directly depend on MockCamera? Why join before closing the camera? What occurs if the producer runs 30 FPS and the consumer takes 100ms? Why is move not zero-copy end-to-end? Which metrics would you add for actual loss and P99 latency?
