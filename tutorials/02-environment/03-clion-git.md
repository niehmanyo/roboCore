# GitHub CLI 与 CLion

Mac 终端：
```bash
brew install gh
gh auth login
gh auth setup-git
gh auth status
```
浏览器设备授权码在终端输出；勿分享 Token。HTTPS 凭证也可用 macOS osxkeychain。避免明文 credential.helper store。

CLion 打开项目根目录，通过 Terminal 进入已有 Docker 容器编译。Settings → Build, Execution, Deployment → Docker 配置 Docker Desktop。在常见 /Users 共享路径下，Virtual machine path 与 Local path 均可为 /Users；容器内的 /workspace/RoboCore 是另一层绑定挂载。以实际 Docker Desktop 配置为准。

```bash
docker inspect robocore-dev --format '{{json .Mounts}}'
```

Docker Toolchain 通常根据镜像创建构建容器，不等于接管现有 robocore-dev。通过 apt 安装的工具仍在现有容器可写层，后续需要 Dockerfile 固化并配置 ROS2 环境，完整索引和调试尚待验收。

协作：独立分支提交 PR 至 master，不直接修改主分支。
