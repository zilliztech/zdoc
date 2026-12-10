---
title: "DropIndex() | Go"
slug: /go/go/Management-DropIndex
sidebar_label: "DropIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションのフィールドからインデックスを削除します。 | Go"
type: docx
token: Fjo3dPXt5o62BPxPefHcUFbtnoc
sidebar_position: 7
keywords: 
  - 異常検知
  - Sentence Transformers
  - レコメンダーシステム
  - 情報検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - DropIndex
  - gov230
displayed_sidebar: goSidebar

---

# DropIndex()

この操作では、コレクションのフィールドからインデックスを削除します。

```go
func (c *Client) DropIndex(ctx context.Context, opt DropIndexOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDropIndexOption(collectionName, indexName)

err := client.DropIndex(ctx, option)
```

**パラメーター：**

- **collectionName**（*string*）

    対象コレクションの名前です。

- **indexName**（*string*）

    インデックスの名前です。

**戻り値の型：**

*error*

**戻り値：**

成功した場合は nil を返し、失敗した場合は発生した問題を説明するエラーを返します。

**エラーハンドリング：**

- **error**

    失敗の詳細を確認するには、`err != nil` をチェックします。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

err = cli.DropIndex(ctx, milvusclient.NewDropIndexOption("my_collection", "my_index"))
if err != nil {
	// handle err
}
```
