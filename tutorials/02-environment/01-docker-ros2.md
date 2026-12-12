# Docker + Ubuntu 22.04 + ROS2 Humble

Mac 负责编辑，Docker Linux 容器负责编译运行。Docker Desktop 在 macOS 上使用 Linux VM，容器共享其 Linux 内核。

Mac 终端：
```bash
uname -m
brew install --cask docker
open -a Docker
docker version
docker run --rm hello-world
docker pull ros:humble-ros-base
cd /path/to/roboCore
docker run -it --name robocore-dev -v "$(pwd):/workspace/RoboCore" -w /workspace/RoboCore ros:humble-ros-base bash
```

仅首次创建容器时运行 docker run；已有容器使用 start/exec。进入容器：
```bash
apt-get update
apt-get install -y build-essential cmake gdb git vim python3-colcon-common-extensions python3-rosdep liburdfdom-tools ros-humble-demo-nodes-cpp ros-humble-xacro ros-humble-robot-state-publisher ros-humble-joint-state-publisher
source /opt/ros/humble/setup.bash
ros2 run demo_nodes_cpp talker
```

另开 Mac 终端执行 docker exec -it robocore-dev bash，然后 source ROS2 环境并运行 ros2 run demo_nodes_cpp listener。预期持续收到 Hello World。GUI/RViz2 另行配置。
