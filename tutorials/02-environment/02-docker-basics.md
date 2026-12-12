# Docker 命令与生命周期

Image 是模板，Container 是实例（类似 Class 与 Object，仅为类比）。Registry 分发镜像，Docker Daemon 管理运行环境。

| 命令 | 作用 |
|---|---|
| docker --version | CLI 版本 |
| docker version | Client/Server 版本 |
| docker pull | 下载镜像 |
| docker images | 查看镜像 |
| docker run | 创建并启动容器 |
| docker ps / ps -a | 查看运行中 / 全部容器 |
| docker start / stop | 启动 / 停止已有容器 |
| docker exec -it NAME bash | 在运行中容器启动交互 Bash |
| docker inspect / logs / stats | 配置、日志、资源 |
| docker rm / rmi | 删除容器 / 镜像 |

run 的 -i 保持 stdin，-t 分配伪终端，--name 指定名称，-v 绑定挂载，-w 设置工作目录，--rm 退出后删除容器。主 Bash 退出会停止本实验容器，exec Bash 退出通常不会。Ctrl+P 再 Ctrl+Q 可分离交互连接。

绑定挂载不是复制；容器删除不删除宿主机挂载文件，但在挂载目录内删文件会影响宿主机。停止容器不丢失其可写层，删除容器会丢失未挂载的数据。

## 日常命令
```bash
docker start robocore-dev
docker exec -it robocore-dev bash
# 容器内 uname -s 显示 Linux；Mac 显示 Darwin
```
