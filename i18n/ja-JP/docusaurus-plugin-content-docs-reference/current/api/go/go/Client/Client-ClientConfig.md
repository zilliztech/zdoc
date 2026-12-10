---
title: "ClientConfig | Go"
slug: /go/go/Client-ClientConfig
sidebar_label: "ClientConfig"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "認証、TLS、再試行、テレメトリ、データベース、gRPC の authority 設定など、Milvus v3 クライアント接続を構成します。 | Go"
type: docx
token: NNQmdw1DloRDi6xeO0acaMfdnib
sidebar_position: 1
keywords: 
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - クラウド
  - ClientConfig
  - gov230
displayed_sidebar: goSidebar

---

# ClientConfig

認証、TLS、再試行、テレメトリ、データベース、gRPC の authority 設定など、Milvus v3 クライアント接続を構成します。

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

**メソッド:**

- `WithTLSConfig(tlsConfig *tls.Config) *ClientConfig`

    カスタム TLS 構成を設定し、TLS 認証を有効にします。

- `WithGrpcAuthority(authority string) *ClientConfig`

    プロキシベースのルーティング用に gRPC の `:authority` ヘッダーを設定します。デフォルトのダイヤルオプションは、クライアントによって別途適用されます。

**戻り値の型:**

*ClientConfig*

**戻り値:**

アドレス、認証、TLS、データベース、gRPC オプションを含む、Milvus クライアントを作成するための構成です。

- **Address** (*string*)

    リモートアドレス（"localhost:19530"）。

- **Username** (*string*)

    認証用のユーザー名です。

- **Password** (*string*)

    認証用のパスワードです。

- **DBName** (*string*)

    このクライアントの DBName です。

- **EnableTLSAuth** (*bool*)

    トランスポートのセキュリティのために TLS 認証を有効にします。

- **APIKey** (*string*)

    API キーです。

- **DialOptions** (*[]grpc.DialOption*)

    GRPC のダイヤルオプションです。

- **RetryRateLimit** (**RetryRateLimitOption*)

    レート制限インターセプターでの再試行のオプションです。

- **DisableConn** (*bool*)

    true に設定すると、クライアントが gRPC 接続を確立できなくなります。

- **TelemetryConfig** (**TelemetryConfig*)

    クライアントのテレメトリ設定を構成します。**TelemetryConfig** には次のメンバーがあります。

    - **Enabled** (*bool*)

        接続開始時にテレメトリを有効にするかどうかです。`false` を指定すると明示的にオプトアウトし、ハートビートを開始しません。

    - **HeartbeatInterval** (*time.Duration*)

        サーバーにハートビートを送信する間隔です（デフォルト: 10 秒）。メトリクスのウィンドウでもあり、各ハートビートには前回のハートビート以降の操作が含まれます。

    - **SamplingRate** (*float64*)

        すべての操作のサンプリングレートです（0.0-1.0、デフォルト: 1.0、つまり 100%）。動的に調整できます。

    - **ErrorMaxCount** (*int*)

        保持するエラーの最大数です。

    - **ClientID** (*string*)

        プロセスの再起動をまたいで、このクライアントをサーバーに識別させます。空の場合、クライアントごとにランダムな UUID が生成されます。継続性のために安定した値（たとえば Pod 名）を設定してください。この値はプロセスごとに一意である必要があります。

- **ServerVersion** (*string*)

    ServerVersion です。

## 例\{#example}

ClientConfig の使用方法を示します。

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

## 注意\{#notes}

- `TelemetryConfig` は、v3 クライアントでのクライアントテレメトリの動作を制御します。
