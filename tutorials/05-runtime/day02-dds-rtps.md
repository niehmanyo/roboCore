# Day 02 — DDS、RTPS 与分布式通信

基准 ROS2 Humble，常规 DDS SIMPLE Discovery；具体行为受 RMW、网络和厂商配置影响。

## 为什么 DDS
Socket 提供基本通信；发现、端点匹配、序列化、数据分发、缓存与可靠性仍需实现。DDS（Data Distribution Service）是数据中心化的分布式发布订阅标准，并非一个具体库。Fast DDS、Cyclone DDS 是实现。
- Domain：逻辑通信域；不同 ROS_DOMAIN_ID 在默认配置下隔离发现，不是安全边界。
- DomainParticipant：组织 DDS 实体并参与发现；ROS Node 不必与 Participant 一一对应。
- Topic：数据名称和类型。
- Publisher / Subscriber：管理 Writer / Reader。
- DataWriter / DataReader：实际数据读写端点。
- ROS2 的 /chatter 常规映射为 DDS rt/chatter。

## SIMPLE Discovery
1. SPDP（Simple Participant Discovery Protocol）：参与者在同一域中通过默认组播或已配置的单播等方式宣布存在、身份、可达地址（locator）；接收方记录远端参与者。
2. SEDP（Simple Endpoint Discovery Protocol）：参与者交换 DataWriter/DataReader 的 Topic、类型、QoS 等元信息。
3. Matching：同一域、有可达网络路径、名称和类型匹配、QoS 兼容后端点可以交换数据。
4. 数据发送：Writer 通过选定传输向 Reader 交付数据；无需中心消息代理。
发现与数据传输是不同阶段。Discovery Server 或其他配置可改变发现策略。发现信息/租约也用于识别失联；不能把发现/匹配当作业务回调成功。
GUID 是端点身份标识，不是 IP 地址；Locator 描述可达传输地址。Domain 不等于 Topic，不应把一个 Node 当成一个 Participant。

## RTPS
DDS 规定数据通信模型和服务语义；DDSI-RTPS（Real-Time Publish-Subscribe）是常见 DDS 互操作协议，定义发现与数据交互的线上消息格式/行为。UDP 是常见底层传输，而非 DDS 或 RTPS 的同义词；实现也可支持共享内存等路径。
常见可靠通信：DATA 携带样本与序列号；HEARTBEAT 告知 Reader Writer 的序列号范围；ACKNACK 表达确认与缺失的序列号；Writer 对仍可用的缺失样本进行重发。缓存、资源限制、时效等影响是否可补齐。可靠 DDS 不意味着业务回调已执行，更不意味着硬实时。
TCP 本身提供可靠字节流；RTPS 可在 UDP 上提供面向消息样本的可靠性。BEST_EFFORT 与 RELIABLE 的工程权衡在 Day 03 详细讲解。

## 面试答题要点
- DDS 与 UDP 不同层：DDS 应用通信标准，RTPS 互操作协议，UDP 底层传输。
- SPDP 找 Participant，SEDP 找 Endpoint；匹配后才通信。
- 不需要应用写死对方 IP，但依然依赖网络可达和发现配置。
- 找得到节点未必收得到消息：检查 Topic、Type、QoS、网络、调度。
- 同域不同 Topic 不匹配，不同域默认不发现；Domain ID 非认证隔离。
- 去中心化降低中心依赖，也有发现流量、网络排障及资源代价。

## 阅读入口
- https://design.ros2.org/articles/Node_to_Participant_mapping.html
- https://design.ros2.org/articles/topic_and_service_names.html
- https://fast-dds.docs.eprosima.com/en/stable/fastdds/discovery/simple.html
- https://fast-dds.docs.eprosima.com/en/2.6.x/fastdds/api_reference/rtps/attributes/WriterTimes.html
- https://docs.ros.org/en/humble/Concepts/Intermediate/About-Domain-ID.html

状态：理论讲解；尚未完成本地实验和面试考核。
