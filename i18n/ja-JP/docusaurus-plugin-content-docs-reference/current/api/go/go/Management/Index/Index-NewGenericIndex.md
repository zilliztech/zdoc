---
title: "NewGenericIndex() | Go"
slug: /go/go/Index-NewGenericIndex
sidebar_label: "NewGenericIndex()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この関数は、高度なユースケース向けのカスタムパラメーターを使用して、汎用インデックス構成を作成します。 | Go"
type: origin
token: shared-Index-NewGenericIndex
displayed_sidebar: goSidebar

---

# NewGenericIndex()

この関数は、高度なユースケース向けのカスタムパラメーターを使用して、汎用インデックス構成を作成します。

```go
func NewGenericIndex(name string, params map[string]string) GenericIndex
```

**パラメーター：**

- **name** (*string*)

    インデックスの名前です。

- **params** (*map[string]string*)

    カスタムインデックスパラメーターのキーと値のペアのマップです。

**戻り値：**

*[インデックス](./Index-Index)*

インデックス構成のインスタンスです。これをインデックスオプション経由で `CreateIndex()` に渡します。

**ビルダーメソッド：**

- `WithMetricType(metricType [MetricType](../MetricType.md))`

    インデックスのメトリクスタイプを設定します。

## 例\{#example}

```go
import (
	"github.com/milvus-io/milvus/client/v3/index"
	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

// Create index configuration
idx := index.NewGenericIndex("my_index", map[string]string{"key": "value"})

// Use with CreateIndex
createIdxOption := milvusclient.NewCreateIndexOption("collection_name", "vector_field", idx)
task, err := client.CreateIndex(ctx, createIdxOption)
```
