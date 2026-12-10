---
title: "GetTelemetry() | Go"
slug: /go/go/Client-GetTelemetry
sidebar_label: "GetTelemetry()"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、クライアント側のメトリクスを収集およびレポートするためのクライアントテレメトリーマネージャーを返します。 | Go"
type: docx
token: DfoBdvU6SoC16Yx8zuEcwgw0nHh
sidebar_position: 5
keywords: 
  - HNSW アルゴリズム
  - ベクトル類似検索
  - 近似最近傍探索
  - DiskANN
  - zilliz
  - zilliz cloud
  - クラウド
  - GetTelemetry()
  - gov230
displayed_sidebar: goSidebar

---

# GetTelemetry()

この操作は、クライアント側のメトリクスを収集およびレポートするためのクライアントテレメトリーマネージャーを返します。

```go
func (c *Client) GetTelemetry() *ClientTelemetryManager
```

**戻り値の型：**

*ClientTelemetryManager*

**戻り値：**

このクライアントに関連付けられたテレメトリーマネージャーです。テレメトリが有効になっていない場合は nil を返します。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

telemetry := cli.GetTelemetry()
if telemetry != nil {
	fmt.Println("Telemetry client ID:", telemetry.GetClientID())
}
```
