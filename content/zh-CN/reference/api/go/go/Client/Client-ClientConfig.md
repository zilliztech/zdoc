---
title: "ClientConfig | Go"
slug: /go/go/Client-ClientConfig
sidebar_label: "ClientConfig"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "配置 Milvus v3 客户端连接，包括身份验证、TLS、重试、遥测、Database 和 gRPC authority 设置。 | Go"
type: docx
token: NNQmdw1DloRDi6xeO0acaMfdnib
sidebar_position: 1
keywords: 
  - 最近邻搜索
  - Agentic RAG
  - RAG LLM 架构
  - 私有 LLM
  - Zilliz
  - Zilliz Cloud
  - 云
  - ClientConfig
  - gov230
displayed_sidebar: goSidebar

---

# ClientConfig

配置 Milvus v3 客户端连接，包括身份验证、TLS、重试、遥测、Database 和 gRPC authority 设置。

```go
type ClientConfig struct {
    Address string
    Username string
    Password string
    DBName string
    EnableTLSAuth bool
    APIKey string
    DialOptions []grpc.DialOption
    RetryRateLimit *RetryRateLimitOption
    DisableConn bool
    TelemetryConfig *TelemetryConfig
    ServerVersion string
}
```

**方法：**

- `WithTLSConfig(tlsConfig *tls.Config) *ClientConfig`

    此方法设置自定义 TLS 配置并启用 TLS 身份验证。

- `WithGrpcAuthority(authority string) *ClientConfig`

    此方法为基于代理的路由设置 gRPC `:authority` 标头；默认拨号选项由客户端单独应用。

**返回类型：**

*ClientConfig*

**返回：**

用于创建 Milvus 客户端的配置，包括地址、身份验证、TLS、Database 和 gRPC 选项。

- **Address**（*string*）

    远程地址，即 "localhost:19530"。

- **Username**（*string*）

    用于身份验证的用户名。

- **Password**（*string*）

    用于身份验证的密码。

- **DBName**（*string*）

    此客户端的 DBName。

- **EnableTLSAuth**（*bool*）

    为传输安全启用 TLS Auth。

- **APIKey**（*string*）

    API key。

- **DialOptions**（*[]grpc.DialOption*）

    GRPC 的拨号选项。

- **RetryRateLimit**（**RetryRateLimitOption*）

    用于在速率限制拦截器上重试的选项。

- **DisableConn**（*bool*）

    设置为 true 时，此选项会阻止客户端建立 gRPC 连接。

- **TelemetryConfig**（**TelemetryConfig*）

    此选项配置客户端遥测设置。**TelemetryConfig** 包含以下成员：

    - **Enabled**（*bool*）

        连接启动时是否启用遥测。值为 `false` 时会显式选择退出，并且不启动心跳。

    - **HeartbeatInterval**（*time.Duration*）

        向服务器发送心跳的频率（默认：10 秒）。它也是指标窗口：每次心跳都会携带自上次心跳以来的操作。

    - **SamplingRate**（*float64*）

        所有操作的采样率（0.0 到 1.0，默认：1.0，即 100%）。可动态调整。

    - **ErrorMaxCount**（*int*）

        要保留的最大错误数。

    - **ClientID**（*string*）

        在进程重启后向服务器标识此客户端。为空时，会为每个客户端生成一个随机 UUID。为保持连续性，请设置一个稳定值（例如 Pod 名称）；该值在每个进程中必须唯一。

- **ServerVersion**（*string*）

    ServerVersion。

## 示例\{#example}

演示 ClientConfig 的用法。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

config := (&milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
}).WithGrpcAuthority("milvus.example.com")

cli, err := milvusclient.New(ctx, config)
if err != nil {
	// handle error
}
defer cli.Close(ctx)
```

## 说明\{#notes}

- `TelemetryConfig` 用于控制 v3 客户端中的客户端遥测行为。
