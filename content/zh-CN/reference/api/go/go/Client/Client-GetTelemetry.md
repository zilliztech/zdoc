---
title: "GetTelemetry() | Go"
slug: /go/go/Client-GetTelemetry
sidebar_label: "GetTelemetry()"
beta: false
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回用于收集和报告客户端指标的客户端遥测管理器。 | Go"
type: docx
token: DfoBdvU6SoC16Yx8zuEcwgw0nHh
sidebar_position: 5
keywords: 
  - HNSW 算法
  - 向量相似性搜索
  - 近似最近邻搜索
  - DiskANN
  - Zilliz
  - Zilliz Cloud
  - 云
  - GetTelemetry()
  - gov230
displayed_sidebar: goSidebar

---

# GetTelemetry()

此操作返回用于收集和报告客户端指标的客户端遥测管理器。

```go
func (c *Client) GetTelemetry() *ClientTelemetryManager
```

**返回类型：**

*ClientTelemetryManager*

**返回：**

返回与此客户端关联的遥测管理器；如果未启用遥测，则返回 nil。

## 示例\{#example}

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
