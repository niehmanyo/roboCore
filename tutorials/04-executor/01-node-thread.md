# Node、Process 与 Thread

Node 是 ROS2 业务及通信单元，Process 是操作系统资源容器，Thread 是执行单元。创建 Camera、Motor、Laser 业务对象不等于创建线程。Node 同理，不拥有必然的专属回调线程。

一个进程可以创建多个 Node，并交给一个 Executor；也可以分布于多个进程。多进程有故障隔离优势，同时存在通信开销。DDS 可能有额外后台线程，不应把 Executor 线程数量当作整个进程线程数量。

## 设备软件类比
Camera/Motor 类 → Node；任务函数 → Callback；任务调度器 → Executor；工作线程 → Thread。类比是职责对应，不是实现等价。

## 自测
5 个 Node 使用一个 SingleThreadedExecutor 有几个回调执行线程？答案：1。Node 最接近 pthread 还是业务模块？答案：业务模块。
