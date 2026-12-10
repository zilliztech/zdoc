---
title: "ResultSet | Go"
slug: /go/go/Vector-ResultSet
sidebar_label: "ResultSet"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "ResultSet インスタンスは、`Search()`、`HybridSearch()`、`Query()`、および `Get()` から返される検索またはクエリの結果セットです。返されたエントリ数、プライマリキー、出力フィールド、およびスコアを保持します。 | Go"
type: docx
token: N4dudTInDoPuE4xPup5c0a60ngO
sidebar_position: 15
keywords: 
  - ハイブリッドベクトル検索
  - 動画重複排除
  - 動画類似検索
  - ベクトル取得
  - zilliz
  - zilliz cloud
  - クラウド
  - ResultSet
  - gov230
displayed_sidebar: goSidebar

---

# ResultSet

`Search()`、`HybridSearch()`、`Query()`、および `Get()` から返される検索またはクエリの結果セットです。返されたエントリ数、プライマリキー、出力フィールド、およびスコアを保持します。

```go
type ResultSet struct {
    ResultCount  int
    GroupByValue column.Column
    IDs          column.Column
    Fields       DataSet
    AggregationBuckets []AggregationBucket
    Scores       []float32
    Recall       float32
    Err          error
}
```

**パラメーター:**

- **ResultCount** (*int*)
返されたエントリ数です。

- **GroupByValue** (*column.Column*)
search/query でグループ化を使用した場合の、グループ化列の値です。

- **IDs** (*column.Column*)
一致したエンティティのプライマリキー列です。

- **Fields** (*DataSet*)
出力フィールドの列です。

- **AggregationBuckets** (*[]AggregationBucket*)
集計がリクエストされた場合の、このクエリの検索集計結果です。各 **AggregationBucket** には、次のメンバーがあります。

    - **Key** (*[]BucketKeyEntry*)

        このバケットを定義するグループ化キーエントリです。

    - **Count** (*int64*)

        このバケット内のエンティティ数です。

    - **Metrics** (*map[string]any*)

        エイリアスをキーとする、計算済みのメトリクス値です。

    - **Hits** (*[]AggregationHit*)

        `top_hits` が設定されている場合の、このバケットの上位ヒットです。

    - **SubGroups** (*[]AggregationBucket*)

        リクエストで `sub_aggregation` が設定されている場合の、ネストされたサブ集計バケットです。

- **Scores** (*[]float32*)
各一致結果のターゲットベクトルまでの距離です。

- **Recall** (*float32*)
検索結果の推定再現率です（Zilliz Cloud によって推定されます）。

- **Err** (*error*)
検索エラーがある場合は、そのエラーです。

**メソッド:**

- `GetColumn(fieldName string) column.Column`

    指定されたフィールド名を持つ列を返します。

- `Len() int`

    返されたエントリ数を返します。

- `Slice(start, end int) ResultSet`

    指定された開始インデックスと終了インデックスの間にある結果のサブセットを返します。

- `Unmarshal(receiver any) error`

    データセットを、行ベースの方法でモデル構造体へのポインターのスライスにアンマーシャルします。ここでは distance/score がアンマーシャルされないことに注意してください。

## 例\{#example}

ResultSet の使用例を示します。

```go
import (
	"context"
	"fmt"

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

rs, err := cli.Query(ctx, milvusclient.NewQueryOption("quick_setup").
	WithFilter("emb_type == 3").
	WithOutputFields("id", "emb_type"))
if err != nil {
	// handle error
}

fmt.Println(rs.Len(), rs.GetColumn("id"))
```
