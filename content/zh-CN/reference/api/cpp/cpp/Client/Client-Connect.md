---
title: "Connect() | C++"
slug: /cpp/cpp/Client-Connect
sidebar_label: "Connect()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作使用给定的连接参数建立客户端与 Milvus 服务器之间的连接。 | C++"
type: docx
token: TuY9d4LfuoEptYxb25HcXmqcncb
sidebar_position: 2
keywords: 
  - 混合搜索
  - 词法搜索
  - 最近邻搜索
  - Agentic RAG
  - Zilliz
  - Zilliz Cloud
  - 云
  - Connect()
  - cppv30
displayed_sidebar: cppSidebar

---

# Connect()

此操作使用给定的连接参数建立客户端与 Milvus 服务器之间的连接。

```cpp
Status Connect(const ConnectParam& connect_param)
```

**参数：**

- **connect_param** (*const ConnectParam&*)

    承载服务器 URI、凭据和连接选项的连接参数。请参见下方的 `### ConnectParam` 部分。

## 请求语法\{#request-syntax}

```cpp
auto status = client->Connect(connect_param);
```

**请求方法：**

不适用；此操作直接接受 `ConnectParam`，没有请求构建器方法。

**返回值：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示连接是否成功建立。

### ConnectParam\{#connectparam}

此类保存传递给 `Connect()` 的连接参数。使用构造函数重载可快速完成设置，然后通过链式调用 `With*()` 方法来配置 TLS、keepalive 和超时等高级设置。

```cpp
// Default constructor
ConnectParam();

// Recommended: URI only (no authentication)
explicit ConnectParam(const std::string& uri);

// Recommended: URI + token
ConnectParam(const std::string& uri, const std::string& token);

// Deprecated: host/port constructors (replaced by URI-based constructors above)
ConnectParam(std::string host, uint16_t port);
ConnectParam(std::string host, uint16_t port, const std::string& token);
ConnectParam(std::string host, uint16_t port, std::string username, std::string password);
```

**参数：**

- **uri** (*const std::string&*)

    设置服务器 Endpoint：对于本地 Milvus，接受 `http://host:port`；对于 Zilliz Cloud，接受 Endpoint URL。

- **token** (*const std::string&*)

    设置 Authorization 标头的值。自托管实例请使用 `"username:password"`，Zilliz Cloud 请使用 API key。

- **host** (*std::string*)

    设置 Milvus proxy 的 IP 地址或主机名。*已弃用，请使用* `uri` *代替*。

- **port** (*uint16_t*)

    设置 Milvus proxy 的端口。*已弃用，请使用* `uri` *代替*。

- **username** (*std::string*)

    设置用于身份验证的用户名。*已弃用，请使用* `token` *代替*。

- **password** (*std::string*)

    设置用于身份验证的密码。*已弃用，请使用* `token` *代替*。

**方法：**

- `WithUri(const std::string& uri)`

    设置服务器 URI。覆盖构造函数中提供的值。默认值：`"http://localhost:19530"`。

- `SetUri(const std::string& uri)`

    设置服务器 URI。

- `WithToken(const std::string& token)`

    设置授权令牌。调用此方法会重置先前通过 `WithAuthorizations()` 设置的所有用户名/password。

- `SetToken(const std::string& token)`

    设置授权令牌。

- `WithAuthorizations(std::string username, std::string password)`

    设置用于身份验证的用户名和密码。调用此方法会重置先前通过 `WithToken()` 设置的任何令牌。

- `SetAuthorizations(std::string username, std::string password)`

    设置用于身份验证的用户名和密码。

- `WithConnectTimeout(uint64_t connect_timeout_ms)`

    等待 gRPC 通道进入 `READY` 状态的超时时间（毫秒）。默认值：`10000`。

- `SetConnectTimeout(uint64_t connect_timeout_ms)`

    等待 gRPC 通道进入 `READY` 状态的超时时间（毫秒）。

- `WithKeepaliveTimeMs(uint64_t keepalive_time_ms)`

    两次保活探测之间的间隔（毫秒）。默认值：`10000`。

- `SetKeepaliveTimeMs(uint64_t keepalive_time_ms)`

    两次保活探测之间的间隔（毫秒）。

- `WithKeepaliveTimeoutMs(uint64_t keepalive_timeout_ms)`

    关闭连接前等待保活探测确认的超时时间（毫秒）。默认值：`5000`。

- `SetKeepaliveTimeoutMs(uint64_t keepalive_timeout_ms)`

    关闭连接前等待保活探测确认的超时时间（毫秒）。

- `WithKeepaliveWithoutCalls(bool keepalive_without_calls)`

    当为 `true` 时，即使没有活动 RPC，也会发送保活探测。默认值：`true`。

- `SetKeepaliveWithoutCalls(bool keepalive_without_calls)`

    当为 `true` 时，即使没有活动 RPC，也会发送保活探测。

- `Compression() const`

    返回连接的传出 gRPC 消息压缩设置。默认为 `GrpcCompression::NONE`。

- `SetCompression(GrpcCompression compression)`

    设置连接的传出 gRPC 消息压缩设置。

- `WithCompression(GrpcCompression compression)`

    选择此连接的传出 gRPC 消息压缩设置。

- `WithRpcDeadlineMs(uint64_t rpc_deadline_ms)`

    单次 RPC 调用允许的最大持续时间（毫秒）。值为 `0` 表示不强制执行截止时间。默认值：`0`。

- `SetRpcDeadlineMs(uint64_t rpc_deadline_ms)`

    单次 RPC 调用允许的最大持续时间（毫秒）。

- `WithTls()`

    启用 TLS 加密，但不验证证书。

- `EnableTls()`

    启用 TLS 加密，但不验证证书。

- `WithTls(const std::string& server_name, const std::string& ca_cert)`

    使用给定的 CA 证书文件路径启用 TLS，并验证服务器证书。

- `EnableTls(const std::string& server_name, const std::string& ca_cert)`

    使用给定的 CA 证书文件路径启用 TLS，并验证服务器证书。

- `WithTls(const std::string& server_name, const std::string& cert, const std::string& key, const std::string& ca_cert)`

    启用双向 TLS（mTLS）。提供客户端证书文件、客户端密钥文件和 CA 证书文件路径。

- `EnableTls(const std::string& server_name, const std::string& cert, const std::string& key, const std::string& ca_cert)`

    启用双向 TLS（mTLS）。提供客户端证书文件、客户端密钥文件和 CA 证书文件路径。

- `DisableTls()`

    禁用 TLS 加密。

- `WithDbName(const std::string& db_name)`

    设置连接后使用的默认 Database。为空时选择服务器的默认 Database。

- `SetDbName(const std::string& db_name)`

    设置连接后使用的默认 Database。为空时选择服务器的默认 Database。

- `WithTelemetryConfig(const TelemetryConfig& config)`

    设置客户端遥测配置。

- `SetTelemetryConfig(const TelemetryConfig& config)`

    设置客户端遥测配置。

#### GrpcCompression\{#grpccompression}

此枚举用于选择应用到连接传出 gRPC 消息的压缩方式。

```cpp
enum class GrpcCompression : uint8_t {
    NONE,
    GZIP,
};
```

**常量：**

- **NONE** (0)

    不对传出的 gRPC 消息应用压缩。这是默认值。

- **GZIP** (1)

    使用 GZIP 压缩传出的 gRPC 消息。

#### TelemetryConfig\{#telemetryconfig}

TelemetryConfig 成员：

**参数：**

- **enabled** (*bool*)

    是否启用遥测报告。默认值：`true`。

- **heartbeat_interval_ms** (*uint64_t*)

    心跳之间的间隔（毫秒），同时也是指标窗口。每次心跳都会携带自上次心跳以来发生的操作。协调器会根据最新窗口之前的窗口回答遥测查询，因此调用方读取到的数据会滞后一到两个间隔。默认值：`10000`。

- **sampling_rate** (*double*)

    已记录操作的采样率（0.0 到 1.0）。默认值：`1.0`。

- **error_max_count** (*size_t*)

    保留的已记录错误的最大数量。默认值：`100`。

- **client_id** (*std::string*)

    可选的稳定标识；为空时会使用随机 UUID。

**异常：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

使用 URI 和 token 凭据连接到 Milvus 服务器，然后检查返回的状态。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
