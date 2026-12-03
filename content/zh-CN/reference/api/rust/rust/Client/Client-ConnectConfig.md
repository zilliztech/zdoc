---
title: "ConnectConfig | Rust"
slug: /rust/rust/Client-ConnectConfig
sidebar_label: "ConnectConfig"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于创建 ClientV2 的连接设置。 | Rust"
type: origin
token: shared-Client-ConnectConfig
displayed_sidebar: rustSidebar

---

# ConnectConfig

用于创建 [ClientV2](./Client-MilvusClientV2) 的连接设置。

```rust
use milvus::v2::ConnectConfig;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .database("books");
```

<NextChannel action="include">

每条 gRPC 消息的大小上限固定为 2 GB（`i32::MAX`），且不可配置，与 Java 和 C++ SDK 保持一致。因此，对于单个响应，接收路径会缓冲并解压最多 2 GB 的数据，所以服务器返回的大型响应可能增加客户端内存用量；如果担心内存占用，请在服务器端限制或过滤结果大小。

</NextChannel>

## 构造函数\{#construction}

- `ConnectConfig::new() -> ConnectConfig`

    创建一个使用 SDK 默认值初始化的值。

**参数：**

<NextChannel action="exclude">

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `uri` | `String` | `"http://localhost:19530"` | Milvus 服务器的 URI，例如 `http://localhost:19530`。 |
| `token` | `Option<String>` | `None` | 形式为 `username:password` 的访问令牌，在作为 gRPC `authorization` 元数据发送前会进行 base64 编码。显式设置的令牌优先于 `username` 和 `password`。 |
| `username` | `Option<String>` | `None` | 与 `password` 一起构成身份验证凭据的用户名。 |
| `password` | `Option<String>` | `None` | 与 `username` 一起构成身份验证凭据的密码。 |
| `tls_server_name` | `Option<String>` | `None` | 覆盖用于验证 Milvus 服务器 TLS 证书的 DNS 名称。 |
| `secure` | `bool` | `false` | 即使 URI 方案为 `http://` 或省略 URI 方案，是否将连接升级为 TLS。 |
| `ca_certificate` | `Option<String>` | `None` | PEM 编码的自定义 CA 证书文件路径。 |
| `client_certificate` | `Option<String>` | `None` | 用于双向 TLS 的 PEM 编码客户端证书文件路径。 |
| `client_key` | `Option<String>` | `None` | 用于双向 TLS 的 PEM 编码客户端私钥文件路径。 |
| `connect_timeout` | `Duration` | `10s` | `ClientV2::new` 等待 Milvus 准备就绪的最长时间。 |
| `rpc_timeout` | `Duration` | `Duration::ZERO` | 应用于每次 RPC 尝试的超时时间；`ZERO` 会禁用超时。 |
| `keepalive_time` | `Duration` | `10s` | 向服务器发送 HTTP/2 保活探测之间的时间。 |
| `keepalive_timeout` | `Duration` | `5s` | 服务器响应保活探测的超时时间。 |
| `keepalive_while_idle` | `bool` | `true` | 连接空闲时是否发送保活探测。 |
| `database` | `String` | `""` | 连接时选择的 Database；为空时使用 `default` Database。 |
| `retry` | `RetryConfig` | `RetryConfig::new()` | 应用于 V2 RPC 调用的重试策略。请参见 [RetryConfig](./Client-RetryConfig)。 |
| `telemetry` | `TelemetryConfig` | `TelemetryConfig::new()` | 客户端遥测设置。请参见 [TelemetryConfig](./Client-TelemetryConfig)。 |

</NextChannel>

<NextChannel action="include">

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `uri` | `String` | `"http://localhost:19530"` | Milvus 服务器的 URI，例如 `http://localhost:19530`。 |
| `token` | `Option<String>` | `None` | 形式为 `username:password` 的访问令牌，在作为 gRPC `authorization` 元数据发送前会进行 base64 编码。显式设置的令牌优先于 `username` 和 `password`。 |
| `username` | `Option<String>` | `None` | 与 `password` 一起构成身份验证凭据的用户名。 |
| `password` | `Option<String>` | `None` | 与 `username` 一起构成身份验证凭据的密码。 |
| `tls_server_name` | `Option<String>` | `None` | 覆盖用于验证 Milvus 服务器 TLS 证书的 DNS 名称。 |
| `secure` | `bool` | `false` | 即使 URI 方案为 `http://` 或省略 URI 方案，是否将连接升级为 TLS。 |
| `ca_certificate` | `Option<String>` | `None` | PEM 编码的自定义 CA 证书文件路径。 |
| `client_certificate` | `Option<String>` | `None` | 用于双向 TLS 的 PEM 编码客户端证书文件路径。 |
| `client_key` | `Option<String>` | `None` | 用于双向 TLS 的 PEM 编码客户端私钥文件路径。 |
| `connect_timeout` | `Duration` | `10s` | `ClientV2::new` 等待 Milvus 准备就绪的最长时间。 |
| `rpc_timeout` | `Duration` | `Duration::ZERO` | 应用于每次 RPC 尝试的超时时间；`ZERO` 会禁用超时。 |
| `keepalive_time` | `Duration` | `10s` | 向服务器发送 HTTP/2 保活探测之间的时间。 |
| `keepalive_timeout` | `Duration` | `5s` | 服务器响应保活探测的超时时间。 |
| `keepalive_while_idle` | `bool` | `true` | 连接空闲时是否发送保活探测。 |
| `zstd_compression` | `bool` | `false` | 是否对传出和传入的 gRPC 消息启用 zstd 压缩。 |
| `database` | `String` | `""` | 连接时选择的 Database；为空时使用 `default` Database。 |
| `retry` | `RetryConfig` | `RetryConfig::new()` | 应用于 V2 RPC 调用的重试策略。请参见 [RetryConfig](./Client-RetryConfig)。 |
| `telemetry` | `TelemetryConfig` | `TelemetryConfig::new()` | 客户端遥测设置。请参见 [TelemetryConfig](./Client-TelemetryConfig)。 |

</NextChannel>

**方法：**

每个字段都有一个消耗型 setter、一个可变 setter 和一个 getter。

<NextChannel action="exclude">

- `uri(mut self, uri: impl Into<String>) -> Self` — 设置服务器 URI。还可使用 `set_uri(&mut self, uri)` 和 `get_uri() -> &str`。
- `token(mut self, token: impl Into<String>) -> Self` — 设置访问令牌。还可使用 `set_token(&mut self, token)` 和 `get_token() -> &Option<String>`。
- `username(mut self, username: impl Into<String>) -> Self` — 设置身份验证用户名。还可使用 `set_username(&mut self, username)` 和 `get_username() -> &Option<String>`。
- `password(mut self, password: impl Into<String>) -> Self` — 设置身份验证密码。还可使用 `set_password(&mut self, password)` 和 `get_password() -> &Option<String>`。
- `tls_server_name(mut self, value: impl Into<String>) -> Self` — 覆盖 TLS 证书验证名称。还可使用 `set_tls_server_name(&mut self, value)` 和 `get_tls_server_name() -> &Option<String>`。
- `secure(mut self, secure: bool) -> Self` — 即使 URI 方案为 `http://` 或省略 URI 方案，也启用 TLS。还可使用 `set_secure(&mut self, secure)` 和 `is_secure() -> bool`。
- `ca_certificate(mut self, value: impl Into<String>) -> Self` — 设置自定义 CA 证书文件路径。还可使用 `set_ca_certificate(&mut self, value)` 和 `get_ca_certificate() -> &Option<String>`。
- `client_certificate(mut self, value: impl Into<String>) -> Self` — 设置用于双向 TLS 的客户端证书文件路径。还可使用 `set_client_certificate(&mut self, value)` 和 `get_client_certificate() -> &Option<String>`。
- `client_key(mut self, value: impl Into<String>) -> Self` — 设置用于双向 TLS 的客户端私钥文件路径。还可使用 `set_client_key(&mut self, value)` 和 `get_client_key() -> &Option<String>`。
- `connect_timeout(mut self, timeout: Duration) -> Self` — 设置最长连接等待时间。还可使用 `set_connect_timeout(&mut self, timeout)` 和 `get_connect_timeout() -> Duration`。
- `rpc_timeout(mut self, timeout: Duration) -> Self` — 设置每次 RPC 的超时时间。还可使用 `set_rpc_timeout(&mut self, timeout)` 和 `get_rpc_timeout() -> Duration`。
- `keepalive_time(mut self, value: Duration) -> Self` — 设置保活探测间隔。还可使用 `set_keepalive_time(&mut self, value)` 和 `get_keepalive_time() -> Duration`。
- `keepalive_timeout(mut self, value: Duration) -> Self` — 设置保活探测超时时间。还可使用 `set_keepalive_timeout(&mut self, value)` 和 `get_keepalive_timeout() -> Duration`。
- `keepalive_while_idle(mut self, value: bool) -> Self` — 设置连接空闲时是否发送保活探测。还可使用 `set_keepalive_while_idle(&mut self, value)` 和 `get_keepalive_while_idle() -> bool`。
- `database(mut self, database: impl Into<String>) -> Self` — 设置连接时选择的 Database。还可使用 `set_database(&mut self, database)` 和 `get_database() -> &str`。
- `retry(mut self, retry: RetryConfig) -> Self` — 设置重试策略。还可使用 `set_retry(&mut self, retry)` 和 `get_retry() -> &RetryConfig`。
- `telemetry(mut self, telemetry: TelemetryConfig) -> Self` — 设置遥测配置。还可使用 `set_telemetry(&mut self, telemetry)` 和 `get_telemetry() -> &TelemetryConfig`。
- `username_password(self, username: &str, password: &str) -> Self` — 同时设置两项凭据，并在未显式调用 `token()` 时派生令牌。

</NextChannel>

<NextChannel action="include">

- `uri(mut self, uri: impl Into<String>) -> Self` — 设置服务器 URI。还可使用 `set_uri(&mut self, uri)` 和 `get_uri() -> &str`。
- `token(mut self, token: impl Into<String>) -> Self` — 设置访问令牌。还可使用 `set_token(&mut self, token)` 和 `get_token() -> &Option<String>`。
- `username(mut self, username: impl Into<String>) -> Self` — 设置身份验证用户名。还可使用 `set_username(&mut self, username)` 和 `get_username() -> &Option<String>`。
- `password(mut self, password: impl Into<String>) -> Self` — 设置身份验证密码。还可使用 `set_password(&mut self, password)` 和 `get_password() -> &Option<String>`。
- `tls_server_name(mut self, value: impl Into<String>) -> Self` — 覆盖 TLS 证书验证名称。还可使用 `set_tls_server_name(&mut self, value)` 和 `get_tls_server_name() -> &Option<String>`。
- `secure(mut self, secure: bool) -> Self` — 即使 URI 方案为 `http://` 或省略 URI 方案，也启用 TLS。还可使用 `set_secure(&mut self, secure)` 和 `is_secure() -> bool`。
- `ca_certificate(mut self, value: impl Into<String>) -> Self` — 设置自定义 CA 证书文件路径。还可使用 `set_ca_certificate(&mut self, value)` 和 `get_ca_certificate() -> &Option<String>`。
- `client_certificate(mut self, value: impl Into<String>) -> Self` — 设置用于双向 TLS 的客户端证书文件路径。还可使用 `set_client_certificate(&mut self, value)` 和 `get_client_certificate() -> &Option<String>`。
- `client_key(mut self, value: impl Into<String>) -> Self` — 设置用于双向 TLS 的客户端私钥文件路径。还可使用 `set_client_key(&mut self, value)` 和 `get_client_key() -> &Option<String>`。
- `connect_timeout(mut self, timeout: Duration) -> Self` — 设置最长连接等待时间。还可使用 `set_connect_timeout(&mut self, timeout)` 和 `get_connect_timeout() -> Duration`。
- `rpc_timeout(mut self, timeout: Duration) -> Self` — 设置每次 RPC 的超时时间。还可使用 `set_rpc_timeout(&mut self, timeout)` 和 `get_rpc_timeout() -> Duration`。
- `keepalive_time(mut self, value: Duration) -> Self` — 设置保活探测间隔。还可使用 `set_keepalive_time(&mut self, value)` 和 `get_keepalive_time() -> Duration`。
- `keepalive_timeout(mut self, value: Duration) -> Self` — 设置保活探测超时时间。还可使用 `set_keepalive_timeout(&mut self, value)` 和 `get_keepalive_timeout() -> Duration`。
- `keepalive_while_idle(mut self, value: bool) -> Self` — 设置连接空闲时是否发送保活探测。还可使用 `set_keepalive_while_idle(&mut self, value)` 和 `get_keepalive_while_idle() -> bool`。
- `zstd_compression(mut self, enabled: bool) -> Self` — 启用或禁用传出和传入 gRPC 消息的 zstd 压缩，默认处于禁用状态。还可使用 `set_zstd_compression(&mut self, enabled)` 和 `get_zstd_compression() -> bool`。当客户端重建其通道时（包括在全球集群故障转移期间），该设置会保留。
- `database(mut self, database: impl Into<String>) -> Self` — 设置连接时选择的 Database。还可使用 `set_database(&mut self, database)` 和 `get_database() -> &str`。
- `retry(mut self, retry: RetryConfig) -> Self` — 设置重试策略。还可使用 `set_retry(&mut self, retry)` 和 `get_retry() -> &RetryConfig`。
- `telemetry(mut self, telemetry: TelemetryConfig) -> Self` — 设置遥测配置。还可使用 `set_telemetry(&mut self, telemetry)` 和 `get_telemetry() -> &TelemetryConfig`。
- `username_password(self, username: &str, password: &str) -> Self` — 同时设置两项凭据，并在未显式调用 `token()` 时派生令牌。

</NextChannel>

## 示例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN")
    .database("books");
let client = ClientV2::new(&config).await?;
```
