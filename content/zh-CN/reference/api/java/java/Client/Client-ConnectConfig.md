---
title: "ConnectConfig | Java"
slug: /java/java/Client-ConnectConfig
sidebar_label: "ConnectConfig"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ConnectConfig 实例保存创建 `MilvusClientV2` 时使用的连接配置。使用构建器模式配置所有连接参数，包括身份验证、TLS、超时和 keepalive 设置。 | Java"
type: docx
token: ErNidktYPodbDxxow0xcV5qHnof
sidebar_position: 5
keywords: 
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - 嵌入模型
  - zilliz
  - zilliz cloud
  - 云
  - ConnectConfig
  - javaV230
displayed_sidebar: javaSidebar

---

# ConnectConfig

ConnectConfig 构建器保存创建 `MilvusClientV2` 实例时使用的连接配置。使用构建器模式配置所有连接参数，包括身份验证、TLS、超时和 keepalive 设置。

```java
ConnectConfig.builder()
    .uri(String uri)
    .token(String token)
    .username(String username)
    .password(String password)
    .dbName(String dbName)
    .connectTimeoutMs(long connectTimeoutMs)
    .keepAliveTimeMs(long keepAliveTimeMs)
    .keepAliveTimeoutMs(long keepAliveTimeoutMs)
    .keepAliveWithoutCalls(boolean keepAliveWithoutCalls)
    .rpcDeadlineMs(long rpcDeadlineMs)
    .secure(Boolean secure)
    .enableZstdCompression(boolean enableZstdCompression)
    .enablePrecheck(boolean enablePrecheck)
    .idleTimeoutMs(long idleTimeoutMs)
    .clientKeyPath(String clientKeyPath)
    .clientPemPath(String clientPemPath)
    .caPemPath(String caPemPath)
    .serverPemPath(String serverPemPath)
    .serverName(String serverName)
    .proxyAddress(String proxyAddress)
    .option(Map<String, String> option)
    .telemetryConfig(TelemetryConfig telemetryConfig)
    .build()
```

**构建器方法：**

- `uri(String uri)`

    **[必需]**

    服务器 Endpoint URI。接受本地 Milvus 实例的 `http://host:port`，或 Zilliz Cloud 的 HTTPS URL。

- `token(String token)`

    用于身份验证的 API key 或 `"username:password"` 字符串。将其用于 Zilliz Cloud API key，或作为 username/password 身份验证的简写。该值默认为 `null`。

- `username(String username)`

    用于身份验证的用户名。与 `password()` 一起使用。如果设置了 `token()`，则会忽略此参数。该值默认为 `null`。

- `password(String password)`

    用于身份验证的密码。与 `username()` 一起使用。该值默认为 `null`。

- `dbName(String dbName)`

    连接后使用的默认 Database 名称。该值默认为 `null`（使用服务器默认值）。

- `connectTimeoutMs(long connectTimeoutMs)`

    连接期间等待 gRPC 通道达到 READY 状态的超时时间（毫秒）。该值默认为 `10000`。

- `keepAliveTimeMs(long keepAliveTimeMs)`

    发送到服务器的 keepalive ping 之间的时间间隔（毫秒）。该值默认为 `10000`。

- `keepAliveTimeoutMs(long keepAliveTimeoutMs)`

    关闭连接前等待 keepalive ping 确认的超时时间（毫秒）。该值默认为 `5000`。

- `keepAliveWithoutCalls(boolean keepAliveWithoutCalls)`

    当为 `true` 时，即使没有活动的 RPC，也会发送 keepalive ping。该值默认为 `true`。

- `rpcDeadlineMs(long rpcDeadlineMs)`

    单次 RPC 调用允许的最长持续时间（毫秒）。值为 `0` 时会禁用截止时间。该值默认为 `0`。

- `secure(Boolean secure)`

    启用 TLS 加密。当 URI 以 `https` 开头时，无论此设置如何，始终会启用 TLS。该值默认为 `false`。

- `enableZstdCompression(boolean enableZstdCompression)`

    启用此连接上 gRPC 消息的 zstd 压缩。启用后，请求将以 zstd 压缩形式发送，并接受经 zstd 压缩的响应。服务器必须支持 zstd gRPC 消息编码。该值默认为 `false`。

- `enablePrecheck(boolean enablePrecheck)`

    当为 `true` 时，在返回客户端前执行连通性检查。该值默认为 `false`。

- `idleTimeoutMs(long idleTimeoutMs)`

    空闲连接经过此时间（毫秒）后关闭。该值默认为 `86400000`（24 小时）。

- `clientKeyPath(String clientKeyPath)`

    用于双向 TLS（mTLS）的客户端私钥文件路径。该值默认为 `null`。

- `clientPemPath(String clientPemPath)`

    用于双向 TLS（mTLS）的客户端证书文件路径。该值默认为 `null`。

- `caPemPath(String caPemPath)`

    用于 TLS 验证的 CA 证书文件路径。该值默认为 `null`。

- `serverPemPath(String serverPemPath)`

    用于单向 TLS 的服务器证书文件路径。该值默认为 `null`。

- `serverName(String serverName)`

    用于 TLS 证书验证的服务器名称覆盖值。该值默认为 `null`。

- `proxyAddress(String proxyAddress)`

    gRPC 连接使用的 HTTP 代理地址。该值默认为 `null`。

- `option(Map<String, String> option)`

    连接时在 `ClientInfo.reserved` 字段中转发到服务器的任意键值对。适合用于传递服务器可理解的客户端元数据或功能标志。默认值为空映射。

- `telemetryConfig(TelemetryConfig telemetryConfig)`

    客户端遥测配置。有关可用设置，请参见 [TelemetryConfig](./Client-TelemetryConfig)。

## 示例\{#example}

```java
import io.milvus.v2.client.ConnectConfig;
import io.milvus.v2.client.MilvusClientV2;

// Connect to a local Milvus instance
ConnectConfig config = ConnectConfig.builder()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN") // replace this with your token
    .build();

// Connect to Zilliz Cloud with an API key
// ConnectConfig config = ConnectConfig.builder()
//     .uri("https://your-instance.zilliz.com")
//     .token("your-api-key")
//     .build();

MilvusClientV2 client = new MilvusClientV2(config);
```
