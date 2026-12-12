// SPDX-License-Identifier: Apache-2.0
#include <chrono>
#include <memory>
#include "rclcpp/rclcpp.hpp"

using namespace std::chrono_literals;

class MotorMonitor : public rclcpp::Node
{
public:
    MotorMonitor() : Node("motor_monitor")
    {
        RCLCPP_INFO(get_logger(), "Motor monitor started (simulated data).");
        timer_ = create_wall_timer(1000ms, [this]() {
            RCLCPP_INFO(get_logger(), "Motor temperature: %.1f C", temperature_);
            temperature_ += 0.5;
        });
    }

private:
    double temperature_{25.0};
    rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char **argv)
{
    rclcpp::init(argc, argv);
    auto node = std::make_shared<MotorMonitor>();
    rclcpp::spin(node);
    rclcpp::shutdown();
    return 0;
}
