---
title: "New() | Go"
slug: /go/go/Client-New
sidebar_label: "New()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会使用指定的配置创建到指定 Milvus 服务器的连接。 | Go"
type: docx
token: TiJxdTD1yoot4TxXHHUchnERn8e
sidebar_position: 4
keywords: 
  - 向量 Database
  - IVF
  - knn
  - 图像搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - New
  - gov230
displayed_sidebar: goSidebar

---

# New()

此操作会使用指定的配置创建到指定 Milvus 服务器的连接。

```go
func New(ctx context.Context, config *ClientConfig) (*Client, error)
```

**参数：**

- **config** （*[ClientConfig](./Client-ClientConfig)*）

    客户端配置，包括服务器地址、身份验证和连接选项。

**返回类型：**

*\*Client, error*

**返回：**

返回一个已连接且可供使用的 Client 实例。如果连接失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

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

// Connect to a local Milvus server
cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	log.Fatal("failed to create client:", err)
}
defer cli.Close(ctx)

collections, err := cli.ListCollections(ctx, milvusclient.NewListCollectionOption())
if err != nil {
	log.Fatal("failed to list collections:", err)
}
fmt.Println(collections)
```
