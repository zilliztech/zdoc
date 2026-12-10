---
title: "QueryIterator() | Go"
slug: /go/go/Vector-QueryIterator
sidebar_label: "QueryIterator()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、一致するエンティティをコレクションからバッチ単位で取得するクエリイテレーターを作成します。一度にすべてメモリに読み込むべきではない大規模な結果セットに使用します。 | Go"
type: docx
token: AGM3dTL6Vorr6XxS3IjcBAbBnVg
sidebar_position: 14
keywords: 
  - 次元削減
  - HNSW アルゴリズム
  - ベクトル類似検索
  - 近似最近傍検索
  - zilliz
  - zilliz cloud
  - クラウド
  - QueryIterator
  - gov230
displayed_sidebar: goSidebar

---

# QueryIterator()

この操作は、一致するエンティティをコレクションからバッチ単位で取得するクエリイテレーターを作成します。一度にすべてメモリに読み込むべきではない大規模な結果セットに使用します。

```go
func (c *Client) QueryIterator(ctx context.Context, option QueryIteratorOption, callOptions ...grpc.CallOption) (QueryIterator, error)
```

## リクエスト構文\{#request-syntax}

```go
client.QueryIterator(ctx, milvusclient.NewQueryIteratorOption(collectionName).
    WithBatchSize(batchSize).
    WithPartitions(partitionNames...).
    WithFilter(expr).
    WithOutputFields(fieldNames...).
    WithConsistencyLevel(consistencyLevel).
    WithIteratorLimit(limit),
)
```

**ビルダーメソッド：**

- `NewQueryIteratorOption(collectionName string)`

    **[必須]**

    指定したコレクションの新しいクエリイテレーターオプションを作成します。

- `WithBatchSize(batchSize int)`

    イテレーションバッチごとに返されるエンティティ数です。デフォルト：`1000`。

- `WithPartitions(partitionNames ...string)`

    クエリ対象のパーティションです。指定しない場合は、すべてのパーティションがクエリされます。

- `WithNamespace(namespace string)`

    クエリイテレーターのスコープをコレクションの名前空間に設定します。

- `WithFilter(expr string)`

    エンティティをフィルターするブール式です。式に一致するエンティティのみが返されます。

- `WithOutputFields(fieldNames ...string)`

    返されるエンティティに含めるフィールドです。指定しない場合は、プライマリキーフィールドのみが返されます。

- `WithConsistencyLevel(consistencyLevel [entity.ConsistencyLevel](../Collection/ConsistencyLevel.md))`

    クエリの一貫性レベルです。デフォルト：`Bounded`。

- `WithIteratorLimit(limit int64)`

    反復処理するエンティティの最大総数です。負の値は無制限を意味します。デフォルト：`Unlimited`（-1）。

**戻り値の型：**

*QueryIterator, error*

**戻り値：**

QueryIterator インターフェースは、クエリ結果へのページ分割されたアクセスを提供します。`io.EOF` が返されるまで、`Next()` を繰り返し呼び出します。

**エラー処理：**

- **error**

    指定されたコレクションが存在しない場合、パラメーターが無効な場合、またはサーバーに到達できない場合です。

## 例\{#example}

```go
import (
    "context"
    "fmt"
    "io"

    "github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx := context.Background()

iter, err := client.QueryIterator(ctx,
    milvusclient.NewQueryIteratorOption("my_collection").
        WithBatchSize(500).
        WithFilter("age > 18").
        WithOutputFields("name", "age"),
)
if err != nil {
    log.Fatal(err)
}

for {
    rs, err := iter.Next(ctx)
    if err == io.EOF {
        break
    }
    if err != nil {
        log.Fatal(err)
    }
    fmt.Printf("Got %d results\n", rs.Len())
}
```

## QueryIterator\{#queryiterator}

`QueryIterator()` メソッドから返される QueryIterator インターフェースです。単一のメソッドがあります。

- `Next(ctx context.Context)`

    クエリ結果の次のバッチを [ResultSet](./Vector-ResultSet) として返します。すべての結果が消費されると、エラーとして `io.EOF` を返します。
