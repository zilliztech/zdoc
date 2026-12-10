---
title: "DescribeCollection() | Go"
slug: /go/go/Collection-DescribeCollection
sidebar_label: "DescribeCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、スキーマとプロパティを含むコレクションの詳細情報を返します。 | Go"
type: docx
token: Gqw1dx2TLodFGCx2prYcTgminRe
sidebar_position: 11
keywords: 
  - ANNS
  - ベクトル検索
  - kNN アルゴリズム
  - HNSW
  - zilliz
  - zilliz cloud
  - クラウド
  - DescribeCollection
  - gov230
displayed_sidebar: goSidebar

---

# DescribeCollection()

この操作は、スキーマとプロパティを含むコレクションの詳細情報を返します。

```go
func (c *Client) DescribeCollection(ctx context.Context, option DescribeCollectionOption, callOptions ...grpc.CallOption) (collection *entity.Collection, err error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDescribeCollectionOption(name)

result, err := client.DescribeCollection(ctx, option)
```

**パラメーター：**

- **name** (*string*)

    対象コレクションの名前です。

**戻り値の型：**

*[entity.コレクション](./Collection-Collection), error*

**戻り値：**

スキーマ、フィールド、プロパティを含むコレクションの説明です。操作が失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	log.Fatal("failed to connect to milvus server: ", err.Error())
}

defer cli.Close(ctx)

collection, err := cli.DescribeCollection(ctx, milvusclient.NewDescribeCollectionOption("quick_setup"))
if err != nil {
	// handle error
}

fmt.Println(collection)
```
