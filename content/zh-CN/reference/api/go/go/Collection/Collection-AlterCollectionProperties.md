---
title: "AlterCollectionProperties() | Go"
slug: /go/go/Collection-AlterCollectionProperties
sidebar_label: "AlterCollectionProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会修改现有 Collection 的属性。 | Go"
type: docx
token: Q9Atd2A9LoykWSxJHuXcq09xnRg
sidebar_position: 5
keywords: 
  - LLM 作为评判者
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - AlterCollectionProperties
  - gov230
displayed_sidebar: goSidebar

---

# AlterCollectionProperties()

此操作会修改现有 Collection 的属性。

```go
func (c *Client) AlterCollectionProperties(ctx context.Context, option AlterCollectionPropertiesOption, callOptions ...grpc.CallOption) error
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewAlterCollectionPropertiesOption(collection).
    WithProperty(key, value)

err := client.AlterCollectionProperties(ctx, option)
```

**参数：**

- **[collection](./Collection-Collection)** (*string*)

    该 Collection。

**构建器方法：**

- `WithProperty(key string, value any)`

    在资源上设置自定义属性键值对。

**返回类型：**

*error*

**返回：**

成功时返回 nil；否则返回说明出错原因的错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

<NextChannel action="exclude">

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
	"github.com/milvus-io/milvus/pkg/v2/common"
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

err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").WithProperty(common.CollectionTTLConfigKey, 60))
if err != nil {
	// handle error
}
```

</NextChannel>

<NextChannel action="include">

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
	"github.com/milvus-io/milvus/pkg/v2/common"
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

err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").WithProperty(common.CollectionTTLConfigKey, 60))
if err != nil {
	// handle error
}

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it.
err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").
	WithProperty(common.CollectionReplicaNumber, 2).
	WithProperty(common.CollectionResourceGroups, "rg1,rg2"))
if err != nil {
	// handle error
}
```

</NextChannel>
