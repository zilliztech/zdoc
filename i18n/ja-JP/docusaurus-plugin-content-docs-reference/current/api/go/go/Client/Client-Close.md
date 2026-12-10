---
title: "Close() | Go"
slug: /go/go/Client-Close
sidebar_label: "Close()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、クライアントの gRPC 接続を閉じ、リソースを解放します。クライアントが不要になったときに呼び出してください。通常は `defer` を介して呼び出します。 | Go"
type: docx
token: W1r5dHqUioRaR7xOyWVcrYPLnvg
sidebar_position: 2
keywords: 
  - Annoy ベクトル検索
  - Milvus
  - Zilliz
  - Milvus ベクトルデータベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - Close
  - gov230
displayed_sidebar: goSidebar

---

# Close()

この操作では、クライアントの gRPC 接続を閉じ、リソースを解放します。クライアントが不要になったときに呼び出してください。通常は `defer` を介して呼び出します。

```go
func (c *Client) Close(ctx context.Context) error
```

**パラメーター:**

- **ctx** (*context.Context*)

    クローズ操作のコンテキストです。このコンテキストは、キャンセルとデッドラインに使用されます。

**戻り値の型:**

*error*

**戻り値:**

成功時は nil を返し、基になる接続のクローズに失敗した場合はエラーを返します。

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
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)
```
