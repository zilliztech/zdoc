---
title: "DescribeRole() | Go"
slug: /go/go/Authentication-DescribeRole
sidebar_label: "DescribeRole()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ロールの説明と権限を含む、ロールの詳細情報を返します。 | Go"
type: docx
token: TfY6dRxjhoz0hexPK8xchxQ4nsh
sidebar_position: 6
keywords: 
  - LLM 評価
  - Sparse と Dense
  - Dense ベクトル
  - Hierarchical Navigable Small Worlds
  - zilliz
  - Zilliz Cloud
  - クラウド
  - DescribeRole
  - gov230
displayed_sidebar: goSidebar

---

# DescribeRole()

この操作は、ロールの説明と権限を含む、ロールの詳細情報を返します。

```go
func (c *Client) DescribeRole(ctx context.Context, option DescribeRoleOption, callOptions ...grpc.CallOption) (*entity.Role, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDescribeRoleOption(roleName).
    WithDbName(dbName)

result, err := client.DescribeRole(ctx, option)
```

**パラメーター:**

- **option** (*DescribeRoleOption*)

    ロールを記述するためのオプションです。作成には `NewDescribeRoleOption` を使用します。

**ビルダーメソッド:**

- `NewDescribeRoleOption(roleName string)`

    ロールを記述するためのオプションを作成します。`roleName` には、記述するロールを指定します。

- `WithDbName(dbName string)`

    操作に使用するデータベースを指定します。

**戻り値の型:**

*\*[entity.Role](./Authentication-Role), error*

**戻り値:**

ロール名、説明、権限を含むロールの説明です。ロールが見つからない場合、または操作が失敗した場合は、エラーを返します。

**エラー処理:**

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

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

role, err := cli.DescribeRole(ctx, milvusclient.NewDescribeRoleOption("my_role"))
if err != nil {
	// handle error
}
log.Println(role)
```
