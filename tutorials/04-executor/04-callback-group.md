# Callback Group 与 Mutex

MutuallyExclusive：同组最多一个回调执行。Reentrant：同组不同回调乃至同一回调的多个实例允许重叠。不同互斥组允许并发。每个 Node 默认组是 MutuallyExclusive。

```cpp
hardware_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
processing_group_ = create_callback_group(rclcpp::CallbackGroupType::Reentrant);
capture_timer_ = create_wall_timer(100ms, [this] { capture(); }, hardware_group_);
exposure_timer_ = create_wall_timer(500ms, [this] { setExposure(); }, hardware_group_);
```
片段省略成员与头文件。组对象应保持生命周期。

相机采集和曝光设置若不能并发访问 SDK，放同一互斥组；独立图像处理可放其他组。互斥组在调度前限制，Mutex 在执行到临界区时同步；后者可保护不同组和独立 std::thread 共享的资源。回调组不能替代 Mutex/Atomic，也不保证线程绑定或优先级。

## 自测
4 线程、一个互斥组，最多几个回调？1。不同互斥组可并发吗？可以。默认组是什么？MutuallyExclusive。
