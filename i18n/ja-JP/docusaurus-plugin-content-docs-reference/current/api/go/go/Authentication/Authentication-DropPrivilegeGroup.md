---
title: "DropPrivilegeGroup() | Go"
slug: /go/go/Authentication-DropPrivilegeGroup
sidebar_label: "DropPrivilegeGroup()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、権限グループを削除します。 | Go"
type: docx
token: Vt7adLFyNoUVsJxfYpdcDdVanae
sidebar_position: 8
keywords: 
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトル DB
  - ベクトルデータベースの例
  - zilliz
  - zilliz cloud
  - クラウド
  - DropPrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# DropPrivilegeGroup()

この操作では、権限グループを削除します。

```go
func (c *Client) DropPrivilegeGroup(ctx context.Context, option DropPrivilegeGroupOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDropPrivilegeGroupOption(groupName)

err := client.DropPrivilegeGroup(ctx, option)
```

**パラメーター:**

- **groupName** (*string*)

    権限グループの名前です。

**戻り値の型:**

*error*

**戻り値:**

成功時は nil を返し、失敗時は問題の内容を示すエラーを返します。

**エラーハンドリング:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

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

err = cli.DropPrivilegeGroup(ctx, milvusclient.NewDropPrivilegeGroupOption("my_priv_group"))
if err != nil {
	// handle error
}
```
