#include <chrono>
#include <cstdint>
#include <exception>
#include <memory>
#include <stdexcept>
#include <thread>

#include "rclcpp/rclcpp.hpp"
#include "sensor_msgs/msg/image.hpp"
#include "robocore_camera_pipeline/qos.hpp"

class VisionNode final : public rclcpp::Node {
 public:
  VisionNode() : Node("vision_processor") {
    const auto ms = declare_parameter<int64_t>("processing_ms", 10);
    if (ms < 0 || ms > 10000) throw std::invalid_argument("processing_ms must be 0..10000");
    processing_ = std::chrono::milliseconds(ms);
    subscriber_ = create_subscription<sensor_msgs::msg::Image>(
        "/camera/image", robocore::declare_camera_qos(*this),
        [this](sensor_msgs::msg::Image::ConstSharedPtr msg) {
          const auto start = now();
          const double latency = (start - rclcpp::Time(msg->header.stamp)).seconds() * 1000.0;
          std::this_thread::sleep_for(processing_);  // simulated algorithm, deliberately blocks callback
          ++count_;
          latency_sum_ += latency;
        });
    timer_ = create_wall_timer(std::chrono::seconds(1), [this] {
      const auto now = std::chrono::steady_clock::now();
      const auto elapsed = std::chrono::duration<double>(now - last_).count();
      RCLCPP_INFO(get_logger(), "completed %.1f frames/s | mean capture-to-callback %.2f ms (%llu frames)",
          count_ / elapsed, count_ ? latency_sum_ / count_ : 0.0,
          static_cast<unsigned long long>(count_));
      last_ = now;
      count_ = 0;
      latency_sum_ = 0.0;
    });
  }

 private:
  rclcpp::Subscription<sensor_msgs::msg::Image>::SharedPtr subscriber_;
  rclcpp::TimerBase::SharedPtr timer_;
  std::chrono::milliseconds processing_{};
  std::chrono::steady_clock::time_point last_{std::chrono::steady_clock::now()};
  std::uint64_t count_{0};
  double latency_sum_{0.0};
};

int main(int argc, char** argv) {
  rclcpp::init(argc, argv);
  int result = 0;
  try {
    rclcpp::spin(std::make_shared<VisionNode>());
  } catch (const std::exception& e) {
    RCLCPP_ERROR(rclcpp::get_logger("vision_processor"), "%s", e.what());
    result = 1;
  }
  if (rclcpp::ok()) rclcpp::shutdown();
  return result;
}
