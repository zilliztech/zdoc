---
title: "Delete() | Go"
slug: /go/go/Vector-Delete
sidebar_label: "Delete()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、主キー値またはフィルター式を使用してコレクションからエンティティを削除します。 | Go"
type: docx
token: UsNSd8reIoOaBCxH2s7cvMIDnUf
sidebar_position: 7
keywords: 
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - ベクトルデータベースの概要
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - Delete
  - gov230
displayed_sidebar: goSidebar

---

# Delete()

この操作では、主キー値またはフィルター式を使用してコレクションからエンティティを削除します。

```go
func (c *Client) Delete(ctx context.Context, option DeleteOption, callOptions ...grpc.CallOption) (DeleteResult, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDeleteOption(collectionName).
    WithExpr(expr).
    WithInt64IDs(fieldName, ids).
    WithStringIDs(fieldName, ids).
    WithPartition(partitionName)

result, err := client.Delete(ctx, option)
```

**パラメーター:**

- **collectionName**（*string*）

    対象コレクションの名前です。

**ビルダーメソッド:**

- `WithExpr(expr string)`

    操作で使用する expr を設定します。

- `WithTemplateParam(key string, val any)`

    式の評価に使用するテンプレートパラメーターを設定します。

- `WithInt64IDs(fieldName string, ids []int64)`

    操作で使用する int64 ID を設定します。

- `WithStringIDs(fieldName string, ids []string)`

    操作で使用する文字列 ID を設定します。

- `WithPartition(partitionName string)`

    操作で使用するパーティションを設定します。

- `WithNamespace(namespace string)`

    削除のスコープをコレクションの namespace に限定します。

**戻り値の型:**

*DeleteResult, error*

**戻り値:**

削除されたエンティティの数を含む、Delete 操作の結果が含まれます。

```go
type DeleteResult struct {
    DeleteCount int64
}
```

**パラメーター:**

- **DeleteCount**（*int64*）

    影響を受けたエンティティの数です。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"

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

res, err := cli.Delete(ctx, milvusclient.NewDeleteOption("quick_setup").
	WithInt64IDs("id", []int64{1, 2, 3}))
if err != nil {
	// handle error
}

fmt.Println(res.DeleteCount)
```
