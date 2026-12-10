---
title: "UseDatabase() | Go"
slug: /go/go/Database-UseDatabase
sidebar_label: "UseDatabase()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、現在のクライアント接続でアクティブなデータベースを切り替えます。 | Go"
type: docx
token: EwKhdwcBuoINVbxxLopcubz7nxa
sidebar_position: 8
keywords: 
  - 動画検索
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - cloud
  - UseDatabase
  - gov230
displayed_sidebar: goSidebar

---

# UseDatabase()

この操作は、現在のクライアント接続でアクティブなデータベースを切り替えます。

```go
func (c *Client) UseDatabase(ctx context.Context, option UseDatabaseOption) error
```

**パラメーター:**

- **dbName** (*string*)

    切り替え先のデータベースの名前です。

**戻り値の型:**

*error*

**戻り値:**

成功した場合は nil を返し、問題が発生した場合はその内容を示すエラーを返します。

**エラー処理:**

- **error**

    失敗の詳細については、`err != nil` を確認してください。

## 例\{#example}

```go
import (
	"context"

	"github.com/milvus-io/milvus/client/v3/milvusclient"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

cli, err := milvusclient.New(ctx, &milvusclient.ClientConfig{
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle err
}
defer cli.Close(ctx)

err = cli.UseDatabase(ctx, milvusclient.NewUseDatabaseOption("my_database"))
if err != nil {
	// handle err
}
```
