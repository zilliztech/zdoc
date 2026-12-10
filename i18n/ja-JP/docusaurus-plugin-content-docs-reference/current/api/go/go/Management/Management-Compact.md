---
title: "Compact() | Go"
slug: /go/go/Management-Compact
sidebar_label: "Compact()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、パフォーマンスを向上させるために小さなデータセグメントをより大きなセグメントにマージする Compaction をトリガーします。 | Go"
type: docx
token: Tex5dSQ3FoaEWGxTo7xcMPISndc
sidebar_position: 2
keywords: 
  - AI チャットボット
  - コサイン距離
  - ベクトルデータベースとは
  - ベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - Compact
  - gov230
displayed_sidebar: goSidebar

---

# Compact()

この操作は、パフォーマンスを向上させるために小さなデータセグメントをより大きなセグメントにマージする Compaction をトリガーします。

```go
func (c *Client) Compact(ctx context.Context, option CompactOption, callOptions ...grpc.CallOption) (int64, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewCompactOption(collectionName)

result, err := client.Compact(ctx, option)
```

**パラメーター：**

- **collectionName**（*string*）

    対象コレクションの名前です。

**戻り値の型：**

*int64, error*

**戻り値：**

数値の結果値です。操作が失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細を確認するには、`err != nil` を確認してください。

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

compactID, err := cli.Compact(ctx, milvusclient.NewCompactOption(collectionName))
if err != nil {
	// handle err
}
fmt.Println(compactID)
```
