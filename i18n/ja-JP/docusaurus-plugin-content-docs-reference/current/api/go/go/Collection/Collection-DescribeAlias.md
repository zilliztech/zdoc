---
title: "DescribeAlias() | Go"
slug: /go/go/Collection-DescribeAlias
sidebar_label: "DescribeAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、エイリアスが指すコレクションを含む、エイリアスに関する詳細情報を返します。 | Go"
type: docx
token: VTjPdvA5XopoUCxDDOLcjpkpnXd
sidebar_position: 10
keywords: 
  - Zilliz ベクトルデータベース
  - Zilliz データベース
  - 非構造化データ
  - ベクトルデータベース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - DescribeAlias
  - gov230
displayed_sidebar: goSidebar

---

# DescribeAlias()

この操作は、エイリアスが指すコレクションを含む、エイリアスに関する詳細情報を返します。

```go
func (c *Client) DescribeAlias(ctx context.Context, option DescribeAliasOption, callOptions ...grpc.CallOption) (*entity.Alias, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDescribeAliasOption(alias)

result, err := client.DescribeAlias(ctx, option)
```

**パラメーター：**

- **option**（*DescribeAliasOption*）

    エイリアスに関する情報を取得するためのオプションです。`NewDescribeAliasOption` を使用して構築します。

**ビルダーメソッド：**

- `NewDescribeAliasOption(alias string)`

    エイリアスに関する情報を取得するためのオプションを作成します。`alias` でエイリアス名を指定します。

**戻り値の型：**

*\*[entity.Alias](./Collection-Alias), error*

**戻り値：**

エイリアス名、対象コレクション、データベース名を含むエイリアスの説明です。操作が失敗した場合はエラーを返します。

**エラー処理：**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "YOUR_CLUSTER_ENDPOINT"})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

alias, err := cli.DescribeAlias(ctx, milvusclient.NewDescribeAliasOption("books_alias"))
if err != nil {
	// handle error
}
log.Println(alias)
```
