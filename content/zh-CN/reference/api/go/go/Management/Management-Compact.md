---
title: "Compact() | Go"
slug: /go/go/Management-Compact
sidebar_label: "Compact()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会触发 Compaction，将小型数据 Segment 合并为更大的 Segment，以提升性能。 | Go"
type: docx
token: Tex5dSQ3FoaEWGxTo7xcMPISndc
sidebar_position: 2
keywords: 
  - AI 聊天机器人
  - 余弦距离
  - 什么是向量 Database
  - 向量 Database
  - zilliz
  - Zilliz Cloud
  - 云
  - Compact
  - gov230
displayed_sidebar: goSidebar

---

# Compact()

此操作会触发 Compaction，将小型数据 Segment 合并为更大的 Segment，以提升性能。

```go
func (c *Client) Compact(ctx context.Context, option CompactOption, callOptions ...grpc.CallOption) (int64, error)
```

## 请求语法\{#request-syntax}

```go
option := milvusclient.NewCompactOption(collectionName)

result, err := client.Compact(ctx, option)
```

**参数：**

- **collectionName** (*string*)

    目标 Collection 的名称。

**返回类型：**

*int64, error*

**返回：**

返回值为数值结果。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

collectionName := `customized_setup_1`

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

compactID, err := cli.Compact(ctx, milvusclient.NewCompactOption(collectionName))
if err != nil {
	// handle err
}
fmt.Println(compactID)
```
