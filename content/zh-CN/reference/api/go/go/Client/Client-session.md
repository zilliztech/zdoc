---
title: "session() | Go"
slug: /go/go/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "在全局集群部署中，此操作会创建一个绑定到目标集群 ID 的轻量级 DQL 会话。 | Go"
type: docx
token: shared-Client-session
sidebar_position: 6
keywords: 
  - session()
  - Zilliz Cloud
  - zilliz cloud
  - 云
  - 全局集群
  - 集群路由
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# session()

在全局集群部署中，创建一个绑定到目标集群 ID 的轻量级 DQL 会话。

<Admonition type="info" icon="📘" title="Notes">

此操作仅适用于 Zilliz Cloud。

</Admonition>

```go
func (c *Client) Session(clusterID string) *Session
```

通过该会话发出的每个 DQL 请求都会在请求参数（`search_params`、`query_params` 或 `rank_params`）中携带集群 ID，以便全局集群网关将其路由到目标集群。会话从不拥有底层连接：它会将每次调用委托给父客户端，并遵循父客户端的重连行为。

**参数：**

- **clusterID** （*string*）

    **[必需]**

    应处理 DQL 请求的目标集群 ID。

**返回：**

*Session*

仅用于 DQL 的父客户端视图，包含以下方法：

- `Search(ctx, option SearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `HybridSearch(ctx, option HybridSearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `Query(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `Get(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `QueryIterator(ctx, option QueryIteratorOption, callOptions ...grpc.CallOption) (QueryIterator, error)`
- `SearchIterator(ctx, option SearchIteratorOption, callOptions ...grpc.CallOption) (SearchIterator, error)`

**常量和错误：**

- `ClusterIDKey` （*string*）：注入 DQL 请求的请求参数键（`"cluster_id"`）。
- `ErrSessionClosed`：在调用 `Close()` 后对会话调用 DQL 操作时返回。

**会话关闭：**

- `Close()`

    将会话标记为已关闭，使新的 DQL 调用返回 `ErrSessionClosed`。它不会取消正在进行的 RPC，也不会等待这些 RPC 或关闭父客户端。关闭父客户端同样会使会话不可用。

## 示例\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

func main() {
	ctx := context.Background()
	cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
		Address: "https://your-cluster-endpoint",
		APIKey:  "YOUR_API_KEY",
	})
	if err != nil {
		log.Fatal(err)
	}
	defer cli.Close(ctx)

	session := cli.Session("your-cluster-id")
	defer session.Close()

	option := milvusclient.NewQueryOption("my_collection").WithLimit(10)
	result, err := session.Query(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("rows: %d", result.Len())
}
```
