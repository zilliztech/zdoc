---
title: "PinSnapshotData() | Go"
slug: /go/go/Snapshot-PinSnapshotData
sidebar_label: "PinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.0
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、コレクションのスナップショットデータをピン留めし、ガベージコレクションの対象にならないようにします。後でデータのピン留めを解除するために使用できるピン ID を返します。 | Go"
type: docx
token: HmEkdVsmRoc2TbxEjtkcKChfnEf
sidebar_position: 8
keywords: 
  - Milvus データベース
  - Milvus ベクトルデータベース
  - Zilliz Cloud
  - Milvus とは
  - zilliz
  - zilliz cloud
  - クラウド
  - PinSnapshotData()
  - gov230
displayed_sidebar: goSidebar

---

# PinSnapshotData()

この操作では、コレクションのスナップショットデータをピン留めし、ガベージコレクションの対象にならないようにします。後でデータのピン留めを解除するために使用できるピン ID を返します。

```go
func (c *Client) PinSnapshotData(ctx context.Context, opt PinSnapshotDataOption, callOptions ...grpc.CallOption) (int64, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewPinSnapshotDataOption("my_snapshot", "my_collection").
    WithDbName("my_db").
    WithTTL(3600)

pinID, err := cli.PinSnapshotData(ctx, option)
```

**パラメーター：**

- **opt** (*PinSnapshotDataOption*)

    スナップショットデータをピン留めするためのオプションです。

**ビルダーメソッド：**

- `NewPinSnapshotDataOption(name string, collectionName string)`
指定したコレクションのスナップショットデータをピン留めするためのオプションを作成します。

- `WithDbName(dbName string)`
コレクションのデータベース名を設定します。

- `WithTTL(ttlSeconds int64)`
ピンの有効期間（TTL）を秒単位で設定します。

**戻り値の型：**

*int64, error*

**戻り値：**

成功した場合はピン ID を返し、操作が失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、err != nil を確認してください。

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

pinID, err := cli.PinSnapshotData(ctx, milvusclient.NewPinSnapshotDataOption("my_snapshot", "quick_setup"))
if err != nil {
	log.Fatal("failed to pin snapshot data: ", err.Error())
}

fmt.Println("Pin ID:", pinID)
```
