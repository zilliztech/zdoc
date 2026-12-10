---
title: "AlterAlias() | Go"
slug: /go/go/Collection-AlterAlias
sidebar_label: "AlterAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のエイリアスを別のコレクションに再割り当てします。 | Go"
type: docx
token: NOBpdRuf2oSRrJxZSYMcOLEcnAE
sidebar_position: 3
keywords: 
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - Milvus データベース
  - zilliz
  - zilliz cloud
  - クラウド
  - AlterAlias
  - gov230
displayed_sidebar: goSidebar

---

# AlterAlias()

この操作は、既存のエイリアスを別のコレクションに再割り当てします。

```go
func (c *Client) AlterAlias(ctx context.Context, option AlterAliasOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewAlterAliasOption(alias, collectionName)

err := client.AlterAlias(ctx, option)
```

**パラメーター：**

- **[alias](./Collection-Alias)**（*string*）

    割り当てるエイリアス名です。

- **collectionName**（*string*）

    対象コレクションの名前です。

**戻り値の型：**

*error*

**戻り値：**

成功した場合は nil を返し、問題が発生した場合はその内容を示すエラーを返します。

**エラーハンドリング：**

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

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

err = cli.AlterAlias(ctx, milvusclient.NewAlterAliasOption("alice", "customized_setup_1"))
if err != nil {
	// handle error
}

aliases, err := cli.ListAliases(ctx, milvusclient.NewListAliasesOption("customized_setup_1"))
if err != nil {
	// handle error
}
fmt.Println(aliases)

aliases, err = cli.ListAliases(ctx, milvusclient.NewListAliasesOption("customized_setup_2"))
if err != nil {
	// handle error
}
fmt.Println(aliases)
```
