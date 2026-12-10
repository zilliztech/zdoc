---
title: "DropFunctionField() | Go"
slug: /go/go/Collection-DropFunctionField
sidebar_label: "DropFunctionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、既存のコレクションから関数名を指定して関数を削除します。 | Go"
type: docx
token: Gp7KdpBhUoFdH0xfPFUcy7A1n7e
sidebar_position: 29
keywords: 
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - 最近傍検索
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - DropFunctionField
  - gov230
displayed_sidebar: goSidebar

---

# DropFunctionField()

この操作では、既存のコレクションから関数名を指定して関数を削除します。

```go
func (c *Client) DropFunctionField(ctx context.Context, opt DropFunctionFieldOption, callOpts ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDropFunctionFieldOption(collectionName, functionName)

err := client.DropFunctionField(ctx, option)
```

**パラメーター：**

- **option**（*DropFunctionFieldOption*）

    関数を削除するためのオプションです。構築には `NewDropFunctionFieldOption` を使用します。

**ビルダーメソッド：**

- `NewDropFunctionFieldOption(collectionName string, functionName string)`

    名前で関数を削除するためのオプションを作成します。`collectionName` はコレクションを指定し、`functionName` は削除する関数を指定します。

**戻り値の型：**

*error*

**戻り値：**

関数が削除されると nil を返します。クライアント側の検証または RPC が失敗した場合はエラーを返します。

**エラーハンドリング：**

- **error**

    検証、リクエストの構築、または RPC が失敗します。失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

err = cli.DropFunctionField(ctx, milvusclient.NewDropFunctionFieldOption("books", "bm25_fn"))
if err != nil {
	// handle error
}
```
