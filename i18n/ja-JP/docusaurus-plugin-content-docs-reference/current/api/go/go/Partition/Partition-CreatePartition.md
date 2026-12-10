---
title: "CreatePartition() | Go"
slug: /go/go/Partition-CreatePartition
sidebar_label: "CreatePartition()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、データを整理するための新しいパーティションをコレクション内に作成します。 | Go"
type: docx
token: J1U2dUEpqo8RiBxWNKZctY72nZs
sidebar_position: 1
keywords: 
  - LLM as a Judge
  - ハイブリッドベクトル検索
  - 動画の重複排除
  - 動画類似検索
  - zilliz
  - Zilliz Cloud
  - クラウド
  - CreatePartition
  - gov230
displayed_sidebar: goSidebar

---

# CreatePartition()

この操作は、データを整理するための新しいパーティションをコレクション内に作成します。

```go
func (c *Client) CreatePartition(ctx context.Context, opt CreatePartitionOption, callOptions ...grpc.CallOption) error
```

**PARAMETERS:**

- **collectionName** (*string*)

    対象のコレクション名です。

- **partitionName** (*string*)

    新しいパーティションの名前です。

**RETURN TYPE:**

*error*

**RETURNS:**

成功した場合は nil を返し、失敗した場合は原因を示すエラーを返します。

**ERROR HANDLING:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"fmt"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "YOUR_CLUSTER_ENDPOINT"

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle error
}

defer cli.Close(ctx)

err = cli.CreatePartition(ctx, milvusclient.NewCreatePartitionOption("quick_setup", "partitionA"))
if err != nil {
	// handle error
}

partitionNames, err := cli.ListPartitions(ctx, milvusclient.NewListPartitionOption("quick_setup"))
if err != nil {
	// handle error
}

fmt.Println(partitionNames)
```
