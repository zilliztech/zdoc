---
title: "PrivilegeGroup | Go"
slug: /go/go/Authentication-PrivilegeGroup
sidebar_label: "PrivilegeGroup"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "まとめて付与できる名前付きの権限グループを表します。 | Go"
type: docx
token: IPv6dB9pdoGXeRxdoL4c70pWnmg
sidebar_position: 17
keywords: 
  - 非構造化データとは
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースベクトルデータベース
  - zilliz
  - Zilliz Cloud
  - クラウド
  - PrivilegeGroup
  - gov230
displayed_sidebar: goSidebar

---

# PrivilegeGroup

まとめて付与できる名前付きの権限グループを表します。

```go
type PrivilegeGroup struct {
    GroupName string
    Privileges []string
}
```

**パラメーター:**

- **GroupName** (*string*)

    権限グループの名前です。

- **Privileges** (*[]string*)

    付与する権限のリストです。

## 例\{#example}

PrivilegeGroup の使用例を示します。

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
for _, group := range groups {
	fmt.Println(group.GroupName, group.Privileges)
}
```
