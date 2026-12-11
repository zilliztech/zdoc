---
title: "インデックス | Go"
slug: /go/go/Index-Index
sidebar_label: "インデックス"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "インデックス構成のインターフェースです。インスタンスを作成するには、NewAutoIndex() や NewHNSWIndex() などのコンストラクター関数を使用します。 | Go"
type: docx
token: ERQodkjAzotUQ3xKvA8c6jmLn3e
sidebar_position: 1
keywords: 
  - ベクトル埋め込みとは何か
  - ベクトルデータベースのチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルデータベースの比較
  - zilliz
  - zilliz cloud
  - クラウド
  - インデックス
  - gov230
displayed_sidebar: goSidebar

---

# インデックス

インデックス構成のインターフェースです。インスタンスを作成するには、NewAutoIndex() や NewHNSWIndex() などのコンストラクター関数を使用します。

```go
type Index interface {
    Name() string
    IndexType() IndexType
    Params() map[string]string
}
```

**メソッド:**

- `Name() string`

    インデックスの名前を返します。

- `IndexType() [IndexType](../IndexType.md)`

    インデックスのアルゴリズム種別を返します。

- `Params() map[string]string`

    インデックスのパラメーターをキーと値のマップとして返します。

## 例\{#example}

インデックスの使用例を示します。

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/entity"
	"github.com/milvus-io/milvus/client/v3/index"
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

idx := index.NewHNSWIndex(entity.COSINE, 32, 128)

task, err := cli.CreateIndex(ctx, milvusclient.NewCreateIndexOption("my_collection", "vector", idx))
if err != nil {
	// handle error
}
err = task.Await(ctx)
if err != nil {
	// handle error
}
```
