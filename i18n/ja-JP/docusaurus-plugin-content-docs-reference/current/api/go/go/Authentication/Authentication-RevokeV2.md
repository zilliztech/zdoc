---
title: "RevokeV2() | Go"
slug: /go/go/Authentication-RevokeV2
sidebar_label: "RevokeV2()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、v2 API を使用してロールから権限を取り消します。 | Go"
type: docx
token: NylxdfK4NoqbPPxPsZ4cOF14n1f
sidebar_position: 30
keywords: 
  - knn アルゴリズム
  - HNSW
  - 非構造化データとは
  - ベクトル埋め込み
  - zilliz
  - Zilliz Cloud
  - クラウド
  - RevokeV2
  - gov230
displayed_sidebar: goSidebar

---

# RevokeV2()

この操作では、v2 API を使用してロールから権限を取り消します。非推奨です。代わりに `RevokePrivilegeV2()` を使用してください。

```go
func (c *Client) RevokeV2(ctx context.Context, option RevokeV2Option, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewRevokeV2Option(roleName, privilegeName, dbName, collectionName).
    WithDbName(dbName)

err := client.RevokeV2(ctx, option)
```

**パラメーター：**

- **roleName** (*string*)

    ロールの名前です。

- **privilegeName** (*string*)

    権限の名前です。

- **dbName** (*string*)

    データベースの名前です。

- **collectionName** (*string*)

    対象コレクションの名前です。

**ビルダーメソッド：**

- `NewRevokeV2Option(roleName, privilegeName, dbName, collectionName string)`

    v2 API を使用して権限を取り消すための新しいオプションを作成します。非推奨です。代わりに `NewRevokePrivilegeV2Option` を使用してください。

- `WithDbName(dbName string)`

    この操作で使用するデータベースを指定します。

**戻り値の型：**

*error*

**戻り値：**

成功時は nil を返します。失敗時は、問題の内容を示すエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細を確認するには、`err != nil` を確認してください。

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
	// handle error
}

defer cli.Close(ctx)

err = cli.RevokeV2(ctx, milvusclient.NewRevokeV2Option("my_role", "Search", "default", "quick_setup"))
if err != nil {
	// handle error
}
```
