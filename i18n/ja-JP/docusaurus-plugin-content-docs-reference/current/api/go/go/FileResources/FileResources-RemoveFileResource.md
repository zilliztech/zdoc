---
title: "RemoveFileResource() | Go"
slug: /go/go/FileResources-RemoveFileResource
sidebar_label: "RemoveFileResource()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、リモートファイルを Milvus から登録解除します。参照されなくなったファイルリソースをクリーンアップする場合に使用します。 | Go"
type: docx
token: V6XSdI2msohQzaxLXNdch5ZJnP2
sidebar_position: 6
keywords: 
  - Annoy ベクトル検索
  - milvus
  - Zilliz
  - milvus ベクトルデータベース
  - zilliz
  - zilliz cloud
  - cloud
  - RemoveFileResource
  - gov230
displayed_sidebar: goSidebar

---

# RemoveFileResource()

この操作は、リモートファイルを Milvus から登録解除します。参照されなくなったファイルリソースをクリーンアップする場合に使用します。

```go
func (c *Client) RemoveFileResource(ctx context.Context, option RemoveFileResourceOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewRemoveFileResourceOption(name)

err := cli.RemoveFileResource(ctx, option)
```

**パラメーター：**

- **name**（*string*）

    登録解除するファイルリソースの名前です。

**ビルダーメソッド：**

- `NewRemoveFileResourceOption(name string)`

    リモートファイルを登録解除するための新しいオプションを作成します。

**戻り値の型：**

*error*

**返り値：**

成功した場合は nil を返し、操作に失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細を確認するには、`err != nil` をチェックしてください。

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

err = cli.RemoveFileResource(ctx, milvusclient.NewRemoveFileResourceOption("embedding_model"))
if err != nil {
	// handle error
}
```
