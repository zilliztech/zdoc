---
title: "DescribeIndex() | Go"
slug: /go/go/Management-DescribeIndex
sidebar_label: "DescribeIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、インデックスの種類とパラメーターを含む詳細情報を返します。 | Go"
type: docx
token: PcKJdVvSkolLwnxpiQUcHO9Mnfh
sidebar_position: 6
keywords: 
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - 質問応答システム
  - LLM-as-a-judge
  - zilliz
  - Zilliz Cloud
  - クラウド
  - DescribeIndex
  - gov230
displayed_sidebar: goSidebar

---

# DescribeIndex()

この操作は、インデックスの種類とパラメーターを含む詳細情報を返します。

```go
func (c *Client) DescribeIndex(ctx context.Context, opt DescribeIndexOption, callOptions ...grpc.CallOption) (IndexDescription, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDescribeIndexOption(collectionName, indexName)

result, err := client.DescribeIndex(ctx, option)
```

**パラメーター:**

- **collectionName** (*string*)

    対象コレクションの名前です。

- **indexName** (*string*)

    インデックスの名前です。

**戻り値の型:**

*IndexDescription, error*

**戻り値:**

種類、メトリクス、パラメーターを含むインデックスの詳細です。操作に失敗した場合は、エラーを返します。

```go
type IndexDescription struct {
    index.Index
    State index.IndexState
    PendingIndexRows int64
    TotalRows int64
    IndexedRows int64
}
```

**パラメーター:**

- **インデックス.インデックス** *（埋め込み）*

    インデックス.インデックス のメソッドを継承します。詳細は、[Index](./Index-Index) を参照してください。

- **State** (*index.IndexState*)

    現在のインデックス状態です。使用可能な値は次の通りです。

    - **IndexStateNone** (0)

        インデックス状態が不明です。

    - **Unissued** (1)

        インデックス作成タスクは送信済みですが、まだ開始されていません。

    - **InProgress** (2)

        インデックスの構築が進行中です。

    - **Finished** (3)

        インデックスの構築が正常に完了しました。

    - **Failed** (4)

        インデックスの構築に失敗しました。

    - **Retry** (5)

        インデックスの構築を再試行しています。

- **PendingIndexRows** (*int64*)

    インデックス作成待ちの行数です。

- **TotalRows** (*int64*)

    行の総数です。

- **IndexedRows** (*int64*)

    インデックス作成済みの行数です。

**エラー処理:**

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

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

indexInfo, err := cli.DescribeIndex(ctx, milvusclient.NewDescribeIndexOption("my_collection", "my_index"))
if err != nil {
	// handle err
}
fmt.Println(indexInfo)
```
