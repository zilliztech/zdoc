---
title: "DescribeSnapshot() | Go"
slug: /go/go/Snapshot-DescribeSnapshot
sidebar_label: "DescribeSnapshot()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、特定のスナップショットに関する詳細なメタデータを取得します。メタデータには、ソースコレクション、パーティション名、作成タイムスタンプ、ストレージの場所が含まれます。 | Go"
type: docx
token: NM44dNuQtoKR9UxlEbqcZrVUnpb
sidebar_position: 2
keywords: 
  - 自然言語検索
  - 類似度検索
  - マルチモーダル RAG
  - LLM ハルシネーション
  - zilliz
  - zilliz cloud
  - クラウド
  - DescribeSnapshot()
  - gov230
displayed_sidebar: goSidebar

---

# DescribeSnapshot()

この操作は、特定のスナップショットに関する詳細なメタデータを取得します。メタデータには、ソースコレクション、パーティション名、作成タイムスタンプ、ストレージの場所が含まれます。

```go
func (c *Client) DescribeSnapshot(ctx context.Context, opt DescribeSnapshotOption, callOptions ...grpc.CallOption) (*milvuspb.DescribeSnapshotResponse, error)
```

## リクエスト構文\{#request-syntax}

```go
option := client.NewDescribeSnapshotOption(snapshotName, collectionName).
    WithDbName(dbName string)

result, err := client.DescribeSnapshot(option)
```

**パラメーター：**

- **snapshotName** (*string*)

    取得するスナップショットの名前です。

- **collectionName** (*string*)

    スナップショットが属するコレクションの名前です。

**ビルダーメソッド：**

- `WithDbName(dbName string)`

    指定したコレクションが属するデータベースを設定します。

**戻り値の型：**

*milvuspb.DescribeSnapshotResponse, error*

**戻り値：**

詳細なスナップショットメタデータを含む DescribeSnapshotResponse オブジェクトです。

```go
type DescribeSnapshotResponse struct {
    Name           string
    Description    string
    CollectionName string
    CreateTs       int64
    S3Location     string
    PartitionNames []string
}
```

**ビルダーメソッド：**

- **Name** (*string*)

    スナップショットの名前です。

- **Description** (*string*)

    スナップショットの説明です。

- **CollectionName** (*string*)

    ソースコレクションの名前です。

- **CreateTs** (*int64*)

    ミリ秒単位の作成タイムスタンプです。

- **S3Location** (*string*)

    スナップショットデータの S3 ストレージの場所です。

- **PartitionNames** (*[]string*)

    スナップショットに含まれるパーティション名の一覧です。

**エラーハンドリング：**

- **error**

    失敗の詳細については、err != nil を確認してください。

## 例\{#example}

```go
import (
	"log"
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
	log.Fatal(err)
}

defer cli.Close(ctx)

option := milvusclient.NewDescribeSnapshotOption("backup_20260418", "my_collection")

resp, err := cli.DescribeSnapshot(ctx, option)
if err != nil {
	// handle error
}

fmt.Println(resp.GetName())
fmt.Println(resp.GetCollectionName())
fmt.Println(resp.GetPartitionNames())
fmt.Println(resp.GetCreateTs())
fmt.Println(resp.GetS3Location())
```
