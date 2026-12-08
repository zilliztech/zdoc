---
title: "GetTelemetry() | C++"
slug: /cpp/cpp/Client-GetTelemetry
sidebar_label: "GetTelemetry()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作返回遥测管理器，用于诊断和自定义命令处理程序。 | C++"
type: docx
token: UxoUdxGonoInL0xixsdcRHNwnll
sidebar_position: 14
keywords: 
  - Zilliz Cloud
  - 什么是 Milvus
  - Milvus Database
  - Milvus Lite
  - zilliz
  - zilliz cloud
  - 云
  - GetTelemetry()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetTelemetry()

此操作返回遥测管理器，用于诊断和自定义命令处理程序。

```cpp
ClientTelemetryManagerPtr GetTelemetry() const
```

## 请求语法\{#request-syntax}

```cpp
auto telemetry = client->GetTelemetry();
```

**请求方法：**

不适用；此操作没有请求对象。

**返回值：**

*ClientTelemetryManagerPtr*

返回已连接客户端的 `std::shared_ptr<ClientTelemetryManager>`；当遥测不可用时返回 `nullptr`。

### ClientTelemetryManager\{#clienttelemetrymanager}

遥测管理器会报告客户端指标和心跳，并处理服务器推送的命令。

**方法：**

- `void AttachChannel(const std::shared_ptr<grpc::Channel>& channel, const std::string& username, const std::string& database, const std::string& uri, const std::string& sdk_version, const std::string& connection_scope = "")`

    将管理器附加到连接。连接作用域内的身份可让管理器在多次重新连接之间复用。

- `void Start()`

    启动 heartbeat/metrics 工作线程。

- `void Stop()`

    停止 heartbeat/metrics 工作线程。

- `bool IsReady() const`

    管理器是否已附加到通道并已启动。

- `bool IsSupported() const`

    已连接的服务器是否报告遥测支持。

- `const std::string& ClientId() const`

    返回心跳和诊断中使用的客户端身份。

- `std::string ConfigHash() const`

    返回生效遥测配置的哈希，该哈希在故障转移期间保持稳定。

- `int64_t LastCommandTimestamp() const`

    返回最后处理的命令的时间戳；如果尚未处理任何命令，则返回 0。

- `TelemetryConfig Config() const`

    返回当前生效的遥测配置。

- `bool MatchesConnection(const TelemetryConfig& config, const std::string& connection_scope) const`

    重新连接时是否可以在不更改用户提供的遥测设置的情况下复用此管理器。

- `std::string LastHeartbeatError() const`

    返回最后一次心跳 RPC 的错误消息；如果尚未发生失败，则为空。

- `void RegisterCommandHandler(const std::string& command_type, CommandHandler handler)`

    为自定义的服务器推送命令类型注册处理程序。处理程序会接收一个 `TelemetryCommand`，并返回一个 `TelemetryCommandReply`。

- `void RecordOperation(const std::string& operation, const google::protobuf::Message& request, std::chrono::steady_clock::time_point started, bool success, const std::string& error_message, const std::string& request_id = "")`

    为当前指标窗口记录一次操作，并从请求消息中推导目标 Collection。

- `void RecordOperation(const std::string& operation, const std::string& collection, std::chrono::steady_clock::time_point started, bool success, const std::string& error_message, const std::string& request_id = "")`

    在显式指定的 Collection 上为当前指标窗口记录一次操作。

- `std::vector<TelemetryError> RecentErrors(size_t max_count = 100) const`

    返回最近记录的错误，按从最早到最晚排序。每个条目都是一个 `TelemetryError`，包含以下成员。

    - **timestamp** (*int64_t*)

        错误发生的时间戳。

    - **operation** (*std::string*)

        产生该错误的操作名称。

    - **error_message** (*std::string*)

        错误消息。

    - **collection** (*std::string*)

        目标 Collection；不适用时为空。

    - **request_id** (*std::string*)

        失败调用的客户端请求 ID；不可用时为空。

- `std::vector<TelemetrySnapshot> MetricsSnapshots() const`

    返回当前配置窗口可用的遥测窗口。每个条目都是一个 `TelemetrySnapshot`，包含以下成员。

    - **timestamp** (*int64_t*)

        窗口的开始时间戳。

    - **end_time** (*int64_t*)

        窗口的结束时间戳。

    - **metrics** (*std::vector&lt;TelemetryOperationMetrics&gt;*)

        此窗口内按操作划分的指标。每个条目都是一个 `TelemetryOperationMetrics`，包含以下成员。

        - **operation** (*std::string*)

            操作名称，例如 `Insert` 或 `Search`。

        - **global** (*TelemetryMetric*)

            跨所有 Collection 聚合的指标。`TelemetryMetric` 包含以下成员。

            - **request_count** (*int64_t*)

                发出的 RPC 尝试次数。

            - **success_count** (*int64_t*)

                成功的 RPC 尝试次数。

            - **error_count** (*int64_t*)

                失败的 RPC 尝试次数。

            - **avg_latency_ms** (*double*)

                平均延迟，以毫秒为单位。

            - **p99_latency_ms** (*double*)

                P99 延迟，以毫秒为单位。

            - **max_latency_ms** (*double*)

                最大延迟，以毫秒为单位。

        - **collection_metrics** (*std::unordered_map&lt;std::string, TelemetryMetric>*)

            按 Collection 名称聚合的指标，每个值都是一个 `TelemetryMetric`，包含上述成员。

- `std::vector<TelemetryCommandReply> PendingCommandReplies() const`

    返回尚未发回服务器的命令回复。每个条目都是一个 `TelemetryCommandReply`，包含以下成员。

    - **command_id** (*std::string*)

        所回复命令的标识符。

    - **success** (*bool*)

        命令是否已成功处理。

    - **error_message** (*std::string*)

        命令失败时的错误消息。

    - **payload** (*std::string*)

        以 JSON 字符串表示的回复负载。

- `void ProcessCommands(const std::vector<TelemetryCommand>& commands)`

    处理服务器推送的命令并生成回复。每个 `TelemetryCommand` 都包含以下成员。

    - **command_id** (*std::string*)

        唯一的命令标识符。

    - **command_type** (*std::string*)

        命令类型，例如 `push_config` 或 `get_config`。

    - **payload** (*std::string*)

        以 JSON 字符串表示的命令负载。

    - **create_time** (*int64_t*)

        命令的创建时间戳。

    - **persistent** (*bool*)

        命令是否必须在客户端重新连接后仍然保留。

    - **target_scope** (*std::string*)

        命令的目标作用域，例如 `config` 或 `collections`。

- `static std::string CalculateConfigHash(const std::vector<TelemetryCommand>& commands)`

    计算服务器根据给定命令推导出的配置哈希。

**错误处理：**

当已连接的客户端没有可用的遥测时，返回 `nullptr`。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"

milvus::TelemetryCommandReply HandlePing(const milvus::TelemetryCommand&) {
    return milvus::TelemetryCommandReply{};
}

auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto telemetry = client->GetTelemetry();
if (telemetry) {
    telemetry->RegisterCommandHandler("ping", HandlePing);
}
```
