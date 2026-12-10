---
title: "DescribeDatabase() | Go"
slug: /go/go/Database-DescribeDatabase
sidebar_label: "DescribeDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、プロパティを含むデータベースの詳細情報を返します。 | Go"
type: docx
token: TA9gd2U0moA7oPx2x9Ocsq8dnud
sidebar_position: 4
keywords: 
  - Zilliz
  - Milvus ベクトルデータベース
  - Milvus データベース
  - Milvus ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - DescribeDatabase
  - gov230
displayed_sidebar: goSidebar

---

# DescribeDatabase()

この操作は、プロパティを含むデータベースの詳細情報を返します。

```go
func (c *Client) DescribeDatabase(ctx context.Context, option DescribeDatabaseOption, callOptions ...grpc.CallOption) (*entity.Database, error)
```

## リクエスト構文\{#request-syntax}

```go
option := milvusclient.NewDescribeDatabaseOption(dbName)

result, err := client.DescribeDatabase(ctx, option)
```

**パラメーター:**

- **dbName** (*string*)

    データベースの名前です。

**戻り値の型:**

*entity.Database, error*

**戻り値:**

プロパティを含むデータベースの説明です。操作に失敗した場合はエラーを返します。

```go
type Database struct {
    Name       string
    Properties map[string]string
}
```

**パラメーター:**

- **Name** (*string*)

    データベースの名前です。

- **Properties** (*map[string]string*)

    データベースのプロパティです。

**エラー処理:**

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

dbName := `test_db`
cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: milvusAddr,
})
if err != nil {
	// handle err
}

db, err := cli.DescribeDatabase(ctx, milvusclient.NewDescribeDatabaseOption(dbName))
if err != nil {
	// handle err
}
log.Println(db)
```
