---
title: "ListPrivilegeGroups() | Go"
slug: /go/go/Authentication-ListPrivilegeGroups
sidebar_label: "ListPrivilegeGroups()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、すべての権限グループと、それらに含まれる権限を一覧表示します。 | Go"
type: docx
token: XbybdCKjgoveJExG4SDcpBjenkg
sidebar_position: 14
keywords: 
  - Chroma ベクトルデータベース
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - zilliz
  - zilliz cloud
  - クラウド
  - ListPrivilegeGroups
  - gov230
displayed_sidebar: goSidebar

---

# ListPrivilegeGroups()

この操作では、すべての権限グループと、それらに含まれる権限を一覧表示します。

```go
func (c *Client) ListPrivilegeGroups(ctx context.Context, option ListPrivilegeGroupsOption, callOptions ...grpc.CallOption) ([]*entity.PrivilegeGroup, error)
```

**戻り値の型:**

*[]*[entity.PrivilegeGroup](./Authentication-PrivilegeGroup), error*

**戻り値:**

権限グループと、それらに含まれる権限の一覧です。操作が失敗した場合は、エラーを返します。

**エラーハンドリング:**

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

groups, err := cli.ListPrivilegeGroups(ctx, milvusclient.NewListPrivilegeGroupsOption())
if err != nil {
	// handle error
}
fmt.Println(groups)
```
