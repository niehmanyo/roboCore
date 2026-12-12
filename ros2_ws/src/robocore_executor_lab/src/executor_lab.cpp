#include <rclcpp/rclcpp.hpp>
#include <rclcpp/executors/single_threaded_executor.hpp>
#include <rclcpp/executors/multi_threaded_executor.hpp>
#include <chrono>
#include <atomic>
#include <iostream>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <memory>
#include <sys/syscall.h>
#include <unistd.h>

using namespace std::chrono_literals;
using Clock = std::chrono::steady_clock;

// All work is simulated. No hardware or shared SDK is accessed.
class Lab : public rclcpp::Node {
public:
  explicit Lab(const std::string & mode) : Node("executor_lab"), epoch_(Clock::now()) {
    if (mode == "reentrant") {
      hardware_group_ = create_callback_group(rclcpp::CallbackGroupType::Reentrant);
      processing_group_ = hardware_group_;
    } else if (mode == "split") {
      hardware_group_ = create_callback_group(rclcpp::CallbackGroupType::MutuallyExclusive);
      processing_group_ = create_callback_group(rclcpp::CallbackGroupType::Reentrant);
    }
    // Null group selects the node's default mutually exclusive group.
    capture_ = create_wall_timer(1000ms, [this] {
      work("capture", 100ms);
    }, hardware_group_);
    exposure_ = create_wall_timer(1000ms, [this] {
      work("exposure", 20ms);
    }, hardware_group_);
    processing_ = create_wall_timer(1000ms, [this] {
      work("image_process", 150ms);
    }, processing_group_);
  }
private:
  void log(const char * name, const char * phase, int active) {
    std::lock_guard<std::mutex> guard(log_mutex_);
    const auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(
      Clock::now() - epoch_).count();
    std::cout << elapsed / 1000.0 << " ms tid=" << ::syscall(SYS_gettid)
              << " " << name << " " << phase << " active=" << active
              << std::endl;
  }
  void work(const char * name, std::chrono::milliseconds duration) {
    const int active = active_.fetch_add(1) + 1;
    log(name, "START", active);
    std::this_thread::sleep_for(duration);
    const int remaining = active_.fetch_sub(1) - 1;
    log(name, "END", remaining);
  }
  Clock::time_point epoch_;
  std::mutex log_mutex_;
  std::atomic<int> active_{0};
  rclcpp::CallbackGroup::SharedPtr hardware_group_, processing_group_;
  rclcpp::TimerBase::SharedPtr capture_, exposure_, processing_;
};

int main(int argc, char ** argv) {
  const auto args = rclcpp::init_and_remove_ros_arguments(argc, argv);
  const std::string mode = args.size() > 1 ? args[1] : "single";
  if (args.size() > 2 || (mode != "single" && mode != "default" &&
      mode != "reentrant" && mode != "split")) {
    std::cerr << "Usage: executor_lab [single|default|reentrant|split]\n";
    rclcpp::shutdown();
    return 2;
  }
  auto node = std::make_shared<Lab>(mode);
  std::cout << "mode=" << mode << " (simulated device work; Ctrl+C to stop)\n";
  if (mode == "single") {
    rclcpp::executors::SingleThreadedExecutor executor;
    executor.add_node(node);
    executor.spin();
  } else {
    rclcpp::executors::MultiThreadedExecutor executor(rclcpp::ExecutorOptions(), 3);
    executor.add_node(node);
    executor.spin();
  }
  rclcpp::shutdown();
  return 0;
}
