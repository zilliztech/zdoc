---
title: "SearchIterator() | Go"
slug: /go/go/Vector-SearchIterator
sidebar_label: "SearchIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、ANN ベクトル検索結果をバッチ単位で取得する検索イテレーターを作成します。メモリに一度にすべて読み込むべきではない大規模な結果セットに使用します。 | Go"
type: docx
token: O8iodvuRpoZswVxoC8Ncq2Wlnqf
sidebar_position: 18
keywords: 
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - zilliz
  - zilliz cloud
  - クラウド
  - SearchIterator
  - gov230
displayed_sidebar: goSidebar

---

# SearchIterator()

この操作では、ANN ベクトル検索結果をバッチ単位で取得する検索イテレーターを作成します。メモリに一度にすべて読み込むべきではない大規模な結果セットに使用します。

```go
func (c *Client) SearchIterator(ctx context.Context, option SearchIteratorOption, callOptions ...grpc.CallOption) (SearchIterator, error)
```

## リクエスト構文\{#request-syntax}

```go
client.SearchIterator(ctx, milvusclient.NewSearchIteratorOption(collectionName, vector).
    WithBatchSize(batchSize).
    WithIteratorLimit(limit).
    WithPartitions(partitionNames...).
    WithFilter(expr).
    WithOutputFields(fieldNames...).
    WithConsistencyLevel(consistencyLevel).
    WithANNSField(annsField).
    WithAnnParam(ap),
)
```

**パラメーター:**

- **collectionName** (*string*)

    対象のコレクションの名前です。

- **vector** (*entity.Vector*)

    検索に使用するクエリベクトルです。

**ビルダーメソッド:**

- `NewSearchIteratorOption(collectionName string, vector entity.Vector)`

    **[必須]**

    指定したコレクションとクエリベクトル用の新しい検索イテレーターオプションを作成します。

- `WithBatchSize(batchSize int)`

    イテレーションバッチごとに返すエンティティ数です。デフォルトは `1000` です。

- `WithIteratorLimit(limit int64)`

    反復処理するエンティティの合計最大数です。負の値は無制限を意味します。デフォルトは `Unlimited`（-1）です。

- `WithPartitions(partitionNames ...string)`

    検索するパーティションです。指定しない場合は、すべてのパーティションが検索されます。

- `WithNamespace(namespace string)`

    検索イテレーターのスコープをコレクションの名前空間に限定します。

- `WithFilter(expr string)`

    エンティティをフィルタリングするブール式です。式に一致するエンティティのみが返されます。

- `WithTemplateParam(key string, val any)`

    式の評価に使用するテンプレートパラメーターを設定します。

- `WithOffset(offset int)`

    一致する結果を返す前にスキップする結果数を設定します。

- `WithOutputFields(fieldNames ...string)`

    返されるエンティティに含めるフィールドです。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    検索の整合性レベルです。デフォルトは `Bounded` です。

- `WithANNSField(annsField string)`

    コレクションに複数のベクトルフィールドがある場合に、検索対象のベクトルフィールドを指定します。

- `WithGroupByField(groupByField string)`

    指定したフィールドで検索結果をグループ化します。

- `WithGroupSize(groupSize int)`

    グループ化が有効な場合に、グループごとに返す結果数を設定します。

- `WithStrictGroupSize(strictGroupSize bool)`

    グループサイズの厳密な上限を適用します。

- `WithIgnoreGrowing(ignoreGrowing bool)`

    検索中に Growing セグメントを無視します。

- `WithAnnParam(ap [index.AnnParam](AnnParam/AnnParam.md))`

    近似最近傍探索のパラメーター（例：nprobe、ef）を設定します。

- `WithSearchParam(key, value string)`

    カスタム検索パラメーターのキーと値のペアを設定します。

**戻り値の型:**

*SearchIterator, error*

**戻り値:**

SearchIterator インターフェースは、検索結果にページ単位でアクセスする機能を提供します。`io.EOF` が返されるまで、`Next()` を繰り返し呼び出してください。

**エラー処理:**

- **error**

    指定したコレクションが存在しない場合、サーバーが検索イテレーターをサポートしていない場合、パラメーターが無効な場合、またはサーバーに到達できない場合に発生します。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"io"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

queryVector := entity.FloatVector([]float32{0.3580376395471989, -0.6023495712049978, 0.18414012509913835})

iter, err := cli.SearchIterator(ctx, milvusclient.NewSearchIteratorOption("quick_setup", queryVector).
	WithBatchSize(500).
	WithIteratorLimit(1000),
)
if err != nil {
	// handle error
}

for {
	rs, err := iter.Next(ctx)
	if err == io.EOF {
		break
	}
	if err != nil {
		// handle error
	}
	fmt.Printf("Got %d results\n", rs.Len())
}
```

## SearchIterator\{#searchiterator}

`SearchIterator()` メソッドによって返される SearchIterator インターフェースです。メソッドは 1 つだけです。

- `Next(ctx context.Context)`

    検索結果の次のバッチを [ResultSet](./Vector-ResultSet) として返します。すべての結果を取得し終えると、エラーとして `io.EOF` を返します。
