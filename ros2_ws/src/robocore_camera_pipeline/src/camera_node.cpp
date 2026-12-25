#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdint>
#include <exception>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <thread>
#include <utility>

#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/image.hpp"
#include "robocore_camera_pipeline/qos.hpp"
#include "robocore_camera_pipeline/camera.hpp"

class CameraNode final : public rclcpp::Node {
 public:
  CameraNode() : Node("camera_driver") {
    const auto w = declare_parameter<int64_t>("width", 640);
    const auto h = declare_parameter<int64_t>("height", 480);
    const auto fps = declare_parameter<int64_t>("fps", 30);
    if (w < 1 || h < 1 || w > 4096 || h > 4096 || fps < 1 || fps > 120) {
      throw std::invalid_argument("dimensions 1..4096, fps 1..120 required");
    }
    camera_ = std::make_unique<robocore::MockCamera>(
        static_cast<uint32_t>(w), static_cast<uint32_t>(h));
    period_ = std::chrono::nanoseconds(1000000000LL / fps);
    publisher_ = create_publisher<sensor_msgs::msg::Image>(
        "/camera/image", robocore::declare_camera_qos(*this));
    stats_ = create_wall_timer(std::chrono::seconds(1), [this] {
      const auto now = std::chrono::steady_clock::now();
      const auto elapsed = std::chrono::duration<double>(now - stats_since_).count();
      const auto count = published_.exchange(0);
      stats_since_ = now;
      RCLCPP_INFO(get_logger(), "publish returns: %.1f frames/s", count / elapsed);
    });
  }

  ~CameraNode() override { stop(); }

  void start() {
    if (worker_.joinable()) throw std::logic_error("already started");
    camera_->open();
    stats_since_ = std::chrono::steady_clock::now();
    {
      std::lock_guard<std::mutex> lock(mutex_);
      running_ = true;
    }
    try {
      worker_ = std::thread([this] { capture_loop(); });
    } catch (...) {
      { std::lock_guard<std::mutex> lock(mutex_); running_ = false; }
      camera_->close();
      throw;
    }
  }

  void stop() noexcept {
    { std::lock_guard<std::mutex> lock(mutex_); running_ = false; }
    cv_.notify_all();
    if (worker_.joinable()) worker_.join();
    camera_->close();
  }

 private:
  void capture_loop() {
    using Clock = std::chrono::steady_clock;
    auto next = Clock::now();
    try {
      while (rclcpp::ok()) {
        {
          std::unique_lock<std::mutex> lock(mutex_);
          if (cv_.wait_until(lock, next, [this] { return !running_; })) break;
        }
        sensor_msgs::msg::Image msg;
        msg.header.stamp = now();  // capture-start time; same ROS clock as receiver
        msg.header.frame_id = "camera_optical_frame";
        auto frame = camera_->grab();
        msg.width = frame.width;
        msg.height = frame.height;
        msg.encoding = "rgb8";
        msg.is_bigendian = false;
        msg.step = frame.width * 3;
        msg.data = std::move(frame.pixels);
        publisher_->publish(msg);
        ++published_;
        next += period_;
        // Skip missed releases, rather than issuing a catch-up burst.
        const auto current = Clock::now();
        if (next <= current) next = current + period_;
      }
    } catch (const std::exception& e) {
      RCLCPP_ERROR(get_logger(), "capture stopped: %s", e.what());
    }
  }

  std::unique_ptr<robocore::ICamera> camera_;
  rclcpp::Publisher<sensor_msgs::msg::Image>::SharedPtr publisher_;
  rclcpp::TimerBase::SharedPtr stats_;
  std::thread worker_;
  std::mutex mutex_;
  std::condition_variable cv_;
  bool running_{false};
  std::chrono::nanoseconds period_{};
  std::atomic<std::uint64_t> published_{0};
  std::chrono::steady_clock::time_point stats_since_{std::chrono::steady_clock::now()};
};

int main(int argc, char** argv) {
  rclcpp::init(argc, argv);
  int result = 0;
  try {
    auto node = std::make_shared<CameraNode>();
    node->start();
    rclcpp::spin(node);
    node->stop();
  } catch (const std::exception& e) {
    RCLCPP_ERROR(rclcpp::get_logger("camera_driver"), "%s", e.what());
    result = 1;
  }
  if (rclcpp::ok()) rclcpp::shutdown();
  return result;
}
