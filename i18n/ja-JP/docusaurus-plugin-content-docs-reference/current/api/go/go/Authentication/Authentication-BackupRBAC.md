---
title: "BackupRBAC() | Go"
slug: /go/go/Authentication-BackupRBAC
sidebar_label: "BackupRBAC()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、ユーザー、ロール、権限付与、および権限グループを含む RBAC メタデータの完全バックアップを作成します。 | Go"
type: docx
token: IXV9dcjNHoDBgXx5jJucsAbYnPd
sidebar_position: 2
keywords: 
  - AI ハルシネーション
  - AI エージェント
  - セマンティック検索
  - 異常検知
  - zilliz
  - zilliz cloud
  - クラウド
  - BackupRBAC
  - gov230
displayed_sidebar: goSidebar

---

# BackupRBAC()

この操作は、ユーザー、ロール、権限付与、および権限グループを含む RBAC メタデータの完全バックアップを作成します。

```go
func (c *Client) BackupRBAC(ctx context.Context, option BackupRBACOption, callOptions ...grpc.CallOption) (*entity.RBACMeta, error)
```

**戻り値の型：**

*\*[entity.RBACMeta](./Authentication-RBACMeta), error*

**戻り値：**

ユーザー、ロール、権限付与、および権限グループを含む、RBAC メタデータの完全なスナップショットです。操作が失敗した場合は、エラーを返します。

**エラー処理：**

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
	Address: "YOUR_CLUSTER_ENDPOINT",
})
if err != nil {
	// handle error
}
defer cli.Close(ctx)

backup, err := cli.BackupRBAC(ctx, milvusclient.NewBackupRBACOption())
if err != nil {
	// handle error
}
fmt.Println(backup)
```
