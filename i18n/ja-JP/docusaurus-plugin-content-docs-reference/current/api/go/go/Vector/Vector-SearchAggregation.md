---
title: "SearchAggregation | Go"
slug: /go/go/Vector-SearchAggregation
sidebar_label: "SearchAggregation"
beta: false
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、`Search()` のバケット集計の 1 レベルについて説明します。`NewSearchAggregation()` を使用して集計仕様を作成し、`WithSearchAggregation()` を介して検索オプションに渡します。 | Go"
type: docx
token: MSU5d8sIDonFYFxLv0Cc88dvnqL
sidebar_position: 25
keywords: 
  - ベクトル埋め込みとは
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - SearchAggregation
  - gov230
displayed_sidebar: goSidebar

---

# SearchAggregation

`Search()` のバケット集計の 1 レベルについて説明します。`NewSearchAggregation()` を使用して集計仕様を作成し、`WithSearchAggregation()` を介して検索オプションに渡します。

```go
type SearchAggregation struct {
    fields         []string
    size           int64
    searchSize     int64
    metrics        map[string]aggregationMetric
    order          []aggregationOrder
    topHits        *TopHits
    subAggregation *SearchAggregation
}
```

**コンストラクター:**

- `NewSearchAggregation(fields []string, size int)`

    検索集計レベルを 1 つ作成します。`fields` はバケット化するフィールドで、`size` は返すバケット数です。

**ビルダーメソッド:**

- `WithSearchSize(searchSize int)`

    この集計レベルの候補バケット予算を設定します。

- `WithMetric(alias, op, fieldName string)`

    集計メトリクスを追加します。`op` は `avg`、`sum`、`count`、`min`、`max` のいずれかです。

- `WithOrder(key, direction string)`

    バケットの並べ替え条件を追加します。`key` はメトリクスのエイリアスまたは `_count` / `_key` のいずれかである必要があります。`direction` は `asc` または `desc` です。

- `WithTopHits(topHits *TopHits)`

    この集計レベルのトップヒット仕様を設定します。

- `WithSubAggregation(sub *SearchAggregation)`

    ネストされた子集計レベルを設定します。

**メソッド:**

- `Validate() error`

    集計仕様を検証し、無効なフィールド、サイズ、メトリクスのオペレーション、または並べ替えキーがある場合はエラーを返します。

## TopHits\{#tophits}

各集計バケット内で返される代表的なヒットについて説明します。

```go
type TopHits struct {
    size int64
    sort []aggregationSort
}
```

**コンストラクター:**

- `NewTopHits(size int)`

    トップヒット仕様を作成します。

**ビルダーメソッド:**

- `WithSort(fieldName, direction string)`

    トップヒットの並べ替え条件を追加します。`direction` は `asc` または `desc` です。

**メソッド:**

- `Validate() error`

    トップヒット仕様を検証します。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

agg := milvusclient.NewSearchAggregation([]string{"category"}, 10).
	WithMetric("avg_score", "avg", "score").
	WithOrder("_count", "desc")

resultSets, err := cli.Search(ctx, milvusclient.NewSearchOption(
	"quick_setup",
	100,
	[]entity.Vector{entity.FloatVector{0.1, 0.2, 0.3}},
).WithSearchAggregation(agg))
if err != nil {
	// handle error
}
_ = resultSets
```
