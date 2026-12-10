---
title: "DropCollection() | Go"
slug: /go/go/Collection-DropCollection
sidebar_label: "DropCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションとそのすべてのデータを完全に削除します。 | Go"
type: docx
token: MPMwdusXRoBFuUxQolHcZBFhn5e
sidebar_position: 13
keywords: 
  - 非構造化データ
  - ベクトルデータベース
  - IVF
  - knn
  - zilliz
  - Zilliz Cloud
  - クラウド
  - DropCollection
  - gov230
displayed_sidebar: goSidebar

---

# DropCollection()

この操作では、コレクションとそのすべてのデータを完全に削除します。

```go
func (c *Client) DropCollection(ctx context.Context, option DropCollectionOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDropCollectionOption(name)

err := client.DropCollection(ctx, option)
```

**パラメーター：**

- **name** (*string*)

    対象コレクションの名前です。

**戻り値の型：**

*error*

**戻り値：**

成功時は nil を返し、失敗時は問題の内容を示すエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

err = cli.DropCollection(ctx, milvusclient.NewDropCollectionOption("customized_setup_2"))
if err != nil {
	// handle err
}
```
