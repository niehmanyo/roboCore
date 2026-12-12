# 单线程与多线程 Executor

```cpp
rclcpp::executors::SingleThreadedExecutor executor;
// 或 rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), 2);
executor.add_node(camera);
executor.add_node(motor);
executor.spin();
```

单线程串行执行回调，多线程允许符合约束的回调并发。Node 不固定绑定线程。

例：Camera 在 0ms 开始处理 300ms，Motor 在 50ms 就绪、耗时 10ms。单线程等待 250ms，总响应 260ms；理想双线程响应 10ms。实际取决于调度、资源、回调组等，不能保证实时性。

设备控制面（状态机、运动控制、异常）与数据面（图像处理、存储）可分离，必要时使用独立 Executor 或进程。增加线程仍要考虑 C++ 数据竞争。

## 自测
线程数多于 Node 数是否保证线程安全？否。spin 是否阻塞其他 std::thread？否。
