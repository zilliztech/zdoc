---
title: "AlterCollectionProperties() | Go"
slug: /go/go/Collection-AlterCollectionProperties
sidebar_label: "AlterCollectionProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のコレクションのプロパティを変更します。 | Go"
type: docx
token: Q9Atd2A9LoykWSxJHuXcq09xnRg
sidebar_position: 5
keywords: 
  - LLM-as-a-Judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画類似検索
  - zilliz
  - zilliz cloud
  - クラウド
  - AlterCollectionProperties
  - gov230
displayed_sidebar: goSidebar

---

# AlterCollectionProperties()

この操作は、既存のコレクションのプロパティを変更します。

```go
func (c *Client) AlterCollectionProperties(ctx context.Context, option AlterCollectionPropertiesOption, callOptions ...grpc.CallOption) error
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewAlterCollectionPropertiesOption(collection).
    WithProperty(key, value)

err := client.AlterCollectionProperties(ctx, option)
```

**パラメーター：**

- **[コレクション](./Collection-Collection)**（*string*）

    コレクションです。

**ビルダーメソッド：**

- `WithProperty(key string, value any)`

    リソースにカスタムプロパティのキーと値のペアを設定します。

**戻り値の型：**

*error*

**戻り値：**

成功した場合は nil を返し、失敗した場合は発生した問題を説明するエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細を確認するには、`err != nil` を確認してください。

## 例\{#example}

<NextChannel action="exclude">

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
	"github.com/milvus-io/milvus/pkg/v2/common"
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

err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").WithProperty(common.CollectionTTLConfigKey, 60))
if err != nil {
	// handle error
}
```

</NextChannel>

<NextChannel action="include">

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
	"github.com/milvus-io/milvus/pkg/v2/common"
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

err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").WithProperty(common.CollectionTTLConfigKey, 60))
if err != nil {
	// handle error
}

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it.
err = cli.AlterCollectionProperties(ctx, milvusclient.NewAlterCollectionPropertiesOption("my_collection").
	WithProperty(common.CollectionReplicaNumber, 2).
	WithProperty(common.CollectionResourceGroups, "rg1,rg2"))
if err != nil {
	// handle error
}
```

</NextChannel>
