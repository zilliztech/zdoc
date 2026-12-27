---
title: "session() | Go"
slug: /go/go/Client-session
sidebar_label: "session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、グローバルクラスターデプロイメントで、対象クラスター ID にバインドされた軽量な DQL セッションを作成します。 | Go"
type: docx
token: shared-Client-session
sidebar_position: 6
keywords: 
  - session()
  - Zilliz Cloud
  - Zilliz Cloud
  - クラウド
  - グローバルクラスター
  - クラスタールーティング
  - gov230
displayed_sidebar: goSidebar

---

# session()

グローバルクラスターデプロイメントで、対象クラスター ID にバインドされた軽量な DQL セッションを作成します。

> **注記：** この操作は Zilliz Cloud にのみ適用されます。

```go
func (c *Client) Session(clusterID string) *Session
```

セッションを通じて発行されるすべての DQL リクエストでは、リクエストパラメーター（`search_params`、`query_params`、または `rank_params`）にクラスター ID が含まれるため、グローバルクラスターゲートウェイがそのリクエストを対象クラスターにルーティングできます。`SearchIterator` の場合、セッションはクローンしたイテレーターオプションにクラスター ID を固定するため、イテレーターのページネーションによって呼び出し元の検索パラメーターが変更されることはありません。セッションは基になる接続を一切所有しません。すべての呼び出しを親クライアントに委譲し、親クライアントの再接続動作に従います。

**パラメーター：**

- **clusterID** (*string*)

    **[必須]**

    DQL リクエストを処理する対象クラスターの ID です。

**戻り値：**

*Session*

親クライアントの DQL 専用ビューで、次のメソッドを備えています。

- `Search(ctx, option SearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `HybridSearch(ctx, option HybridSearchOption, callOptions ...grpc.CallOption) ([]ResultSet, error)`
- `Query(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `Get(ctx, option QueryOption, callOptions ...grpc.CallOption) (ResultSet, error)`
- `QueryIterator(ctx, option QueryIteratorOption, callOptions ...grpc.CallOption) (QueryIterator, error)`
- `SearchIterator(ctx, option SearchIteratorOption, callOptions ...grpc.CallOption) (SearchIterator, error)`

**定数とエラー：**

- `ClusterIDKey` (*string*): DQL リクエストに挿入されるリクエストパラメーターキー（`"cluster_id"`）です。
- `ErrSessionClosed`: セッションで `Close()` を呼び出した後に DQL 操作を呼び出すと返されます。

**セッションのクローズ：**

- `Close()`

    セッションをクローズ済みとしてマークし、新しい DQL 呼び出しが `ErrSessionClosed` を返すようにします。進行中の RPC はキャンセルせず、完了を待機せず、親クライアントもクローズしません。親クライアントをクローズすると、セッションも使用できなくなります。

## 例\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

func main() {
	ctx := context.Background()
	cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
		Address: "https://your-cluster-endpoint",
		APIKey:  "YOUR_API_KEY",
	})
	if err != nil {
		log.Fatal(err)
	}
	defer cli.Close(ctx)

	session := cli.Session("your-cluster-id")
	defer session.Close()

	option := milvusclient.NewQueryOption("my_collection").WithLimit(10)
	result, err := session.Query(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("rows: %d", result.Len())
}
```
