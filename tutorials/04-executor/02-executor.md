# Executor、Wait Set 与 spin

传统线程池常由生产者 submit 任务，再由工作线程取出。ROS2 Executor 等待 Timer、Subscription、Service 等就绪事件，再选择允许执行的回调。Wait Set 与 epoll 的等待思想相似，但并非同一实现，真实 Executor 不保证 FIFO。

```cpp
rclcpp::init(argc, argv);
auto node = std::make_shared<MotorMonitor>();
rclcpp::spin(node);
rclcpp::shutdown();
```

spin 持续等待与执行，直到退出条件满足；它是阻塞调用，后续代码在返回后执行，不是每次回调结束就执行。其他已启动的线程仍可运行。

## 自测
Executor 如何获知任务？等待事件就绪。spin 后面的日志何时输出？spin 返回后。单线程相机回调阻塞 3 秒时，电机回调须等待。
