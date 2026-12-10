---
title: "WithExtraIndexParams() | Go"
slug: /go/go/Index-WithExtraIndexParams
sidebar_label: "WithExtraIndexParams()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此函数将额外的原始构建参数合并到现有索引配置中。对于类型化构造函数未公开的引擎参数，这是一种变通方式。 | Go"
type: origin
token: shared-Index-WithExtraIndexParams
displayed_sidebar: goSidebar

---

# WithExtraIndexParams()

此函数将额外的原始构建参数合并到现有索引配置中。对于类型化构造函数未公开的引擎参数，这是一种变通方式。

```go
func WithExtraIndexParams(idx Index, extra map[string]string) Index
```

**参数：**

- **idx** (*[Index](./Index-Index)*)

    要扩展的索引配置。

- **extra** (*map[string]string*)

    要合并的额外构建参数。`index_type` 和 `metric_type` 为保留项，会被静默忽略——请为您实际需要的索引使用相应的构造函数。其他任何键都会覆盖原有值。

**返回：**

*[Index](./Index-Index)*

封装后的索引配置。参数会原样转发；服务器会校验名称和范围。

## 示例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration and extend it with an extra param
base := index.NewHNSWIndex(entity.COSINE, 16, 200)
idx := index.WithExtraIndexParams(base, map[string]string{"ef_search": "64"})

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
