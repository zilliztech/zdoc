---
title: "ListUsers() | Go"
slug: /go/go/Authentication-ListUsers
sidebar_label: "ListUsers()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、Milvus インスタンス内のすべてのユーザーを一覧表示します。 | Go"
type: docx
token: M6AhdT0bvoytK5x81QdciNKnnLd
sidebar_position: 16
keywords: 
  - 自然言語処理
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - zilliz
  - Zilliz Cloud
  - クラウド
  - ListUsers
  - gov230
displayed_sidebar: goSidebar

---

# ListUsers()

この操作では、Milvus インスタンス内のすべてのユーザーを一覧表示します。

```go
func (c *Client) ListUsers(ctx context.Context, opt ListUserOption, callOpts ...grpc.CallOption) ([]string, error)
```

**戻り値の型:**

*[]string, error*

**戻り値:**

名前のリストです。操作に失敗した場合は、エラーを返します。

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
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

users, err := cli.ListUsers(ctx, milvusclient.NewListUserOption())
if err != nil {
	// handle error
}
fmt.Println(users)
```
