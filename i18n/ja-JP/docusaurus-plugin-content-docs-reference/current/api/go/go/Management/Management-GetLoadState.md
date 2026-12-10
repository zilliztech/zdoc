---
title: "GetLoadState() | Go"
slug: /go/go/Management-GetLoadState
sidebar_label: "GetLoadState()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションまたはパーティションの現在のロード状態と進行状況を返します。 | Go"
type: docx
token: GnxodY26PoUgOIxa5ihc2e0MnK0
sidebar_position: 12
keywords: 
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - 埋め込みモデル
  - zilliz
  - zilliz cloud
  - クラウド
  - GetLoadState
  - gov230
displayed_sidebar: goSidebar

---

# GetLoadState()

この操作は、コレクションまたはパーティションの現在のロード状態と進行状況を返します。

```go
func (c *Client) GetLoadState(ctx context.Context, option GetLoadStateOption, callOptions ...grpc.CallOption) (entity.LoadState, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewGetLoadStateOption(collectionName, partitionNames)

result, err := client.GetLoadState(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

- **partitionNames** (*...string*)

    パーティションの名前です。

**戻り値の型:**

*[entity.LoadState](./Management-LoadState)、error*

**戻り値:**

コレクションまたはパーティションの現在のロード状態です。操作に失敗した場合は、エラーを返します。

**エラー処理:**

- **error**

    失敗の詳細を確認するには、`err != nil` をチェックしてください。

## 例\{#example}

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

collectionName := `customized_setup_1`

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

loadState, err := cli.GetLoadState(ctx, milvusclient.NewGetLoadStateOption(collectionName))
if err != nil {
	// handle err
}
fmt.Println(loadState)
```
