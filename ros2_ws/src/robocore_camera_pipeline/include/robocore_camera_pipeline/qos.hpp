#pragma once

#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <string>

#include "rclcpp/rclcpp.hpp"

namespace robocore {

// Startup configuration for each independent endpoint, not a live QoS update.
inline rclcpp::QoS declare_camera_qos(rclcpp::Node& node) {
  const auto depth = node.declare_parameter<int64_t>("qos_depth", 10);
  const auto reliability =
      node.declare_parameter<std::string>("qos_reliability", "reliable");
  if (depth < 1 || depth > 100) {
    throw std::invalid_argument("qos_depth must be 1..100");
  }
  rclcpp::QoS qos(static_cast<std::size_t>(depth));  // KEEP_LAST
  if (reliability == "reliable") {
    qos.reliable();
  } else if (reliability == "best_effort") {
    qos.best_effort();
  } else {
    throw std::invalid_argument("qos_reliability must be reliable or best_effort");
  }
  RCLCPP_INFO(node.get_logger(), "QoS: depth=%lld reliability=%s",
              static_cast<long long>(depth), reliability.c_str());
  return qos;
}

}  // namespace robocore
