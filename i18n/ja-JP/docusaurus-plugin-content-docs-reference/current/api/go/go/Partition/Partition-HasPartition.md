---
title: "HasPartition() | Go"
slug: /go/go/Partition-HasPartition
sidebar_label: "HasPartition()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションにパーティションが存在するかどうかを確認します。 | Go"
type: docx
token: Qn1ddXN3ho1R9ixA2qRcr0JanJb
sidebar_position: 4
keywords: 
  - RAG ベクトルデータベース
  - ベクトル DB とは
  - ベクトルデータベースとは
  - ベクトルデータベース比較
  - zilliz
  - zilliz cloud
  - クラウド
  - HasPartition
  - gov230
displayed_sidebar: goSidebar

---

# HasPartition()

この操作では、コレクションにパーティションが存在するかどうかを確認します。

```go
func (c *Client) HasPartition(ctx context.Context, opt HasPartitionOption, callOptions ...grpc.CallOption) (has bool, err error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewHasPartitionOption(collectionName, partitionName)

result, err := client.HasPartition(ctx, option)
```

**パラメーター：**

- **collectionName** (*string*)

対象コレクションの名前です。

- **partitionName** (*string*)

確認するパーティションの名前です。

**戻り値の型：**

*has bool, err error*

**戻り値：**

リソースが存在するかどうかを示すブール値です。操作に失敗した場合はエラーを返します。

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

defer cli.Close(ctx)
result, err := cli.HasPartition(ctx, milvusclient.NewHasPartitionOption("quick_setup", "partitionA"))
if err != nil {
	// handle error
}

fmt.Println(result)
```
