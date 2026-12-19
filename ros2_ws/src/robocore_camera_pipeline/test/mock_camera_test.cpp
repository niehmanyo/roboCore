#include "robocore_camera_pipeline/camera.hpp"
#include <iostream>
#include <stdexcept>

void require(bool condition) {
  if (!condition) throw std::runtime_error("test assertion failed");
}
template <class Fn> void expect_logic(Fn fn) {
  bool caught = false;
  try { fn(); } catch (const std::logic_error&) { caught = true; }
  require(caught);
}
int main() {
  robocore::MockCamera camera(4, 2);
  expect_logic([&] { camera.grab(); });
  camera.open();
  expect_logic([&] { camera.open(); });
  auto first = camera.grab();
  auto second = camera.grab();
  require(first.width == 4 && first.height == 2 && first.pixels.size() == 24);
  require(first.pixels.front() == 0 && second.pixels.front() == 1);
  camera.close();
  camera.close();
  expect_logic([&] { camera.grab(); });
  camera.open();
  require(camera.grab().pixels.front() == 0);
  camera.close();
  bool bad = false;
  try { robocore::MockCamera invalid(0, 2); } catch (const std::invalid_argument&) { bad = true; }
  require(bad);
  std::cout << "mock camera tests passed\n";
}
