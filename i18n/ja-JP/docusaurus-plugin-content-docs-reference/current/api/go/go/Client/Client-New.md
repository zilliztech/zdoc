---
title: "New() | Go"
slug: /go/go/Client-New
sidebar_label: "New()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、指定された構成を使用して、指定された Milvus サーバーへの接続を作成します。 | Go"
type: docx
token: TiJxdTD1yoot4TxXHHUchnERn8e
sidebar_position: 4
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - New
  - gov230
displayed_sidebar: goSidebar

---

# New()

この操作では、指定された構成を使用して、指定された Milvus サーバーへの接続を作成します。

```go
func New(ctx context.Context, config *ClientConfig) (*Client, error)
```

**パラメーター:**

- **config** (*[ClientConfig](./Client-ClientConfig)*)

    サーバーアドレス、認証、および接続オプションを含むクライアント構成です。

**戻り値の型:**

*\*Client, error*

**戻り値:**

使用可能な接続済みの Client インスタンスです。接続に失敗すると、エラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

// Connect to a local Milvus server
cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	log.Fatal("failed to create client:", err)
}
defer cli.Close(ctx)

collections, err := cli.ListCollections(ctx, milvusclient.NewListCollectionOption())
if err != nil {
	log.Fatal("failed to list collections:", err)
}
fmt.Println(collections)
```
