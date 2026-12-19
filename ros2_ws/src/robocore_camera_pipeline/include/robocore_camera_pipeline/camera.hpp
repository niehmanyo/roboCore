#pragma once

#include <cstdint>
#include <stdexcept>
#include <vector>

namespace robocore {

struct Frame {
  std::uint32_t width{};
  std::uint32_t height{};
  std::vector<std::uint8_t> pixels;
};

// Single-owner interface: open/grab/close must not run concurrently.
class ICamera {
 public:
  virtual ~ICamera() = default;
  virtual void open() = 0;
  virtual Frame grab() = 0;
  virtual void close() noexcept = 0;
};

class MockCamera final : public ICamera {
 public:
  MockCamera(std::uint32_t width, std::uint32_t height)
      : width_(width), height_(height) {
    if (width == 0 || height == 0 || width > 4096 || height > 4096) {
      throw std::invalid_argument("dimensions must be 1..4096");
    }
  }

  void open() override {
    if (opened_) throw std::logic_error("camera already open");
    opened_ = true;
    sequence_ = 0;
  }

  Frame grab() override {
    if (!opened_) throw std::logic_error("camera is closed");
    Frame frame;
    frame.width = width_;
    frame.height = height_;
    // RGB8 uniform pattern, changing each frame; intentionally allocates in V1.
    frame.pixels.assign(static_cast<std::size_t>(width_) * height_ * 3,
                        static_cast<std::uint8_t>(sequence_++));
    return frame;
  }

  void close() noexcept override { opened_ = false; }

 private:
  std::uint32_t width_;
  std::uint32_t height_;
  std::uint32_t sequence_{0};
  bool opened_{false};
};

}  // namespace robocore
