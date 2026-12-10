---
title: "BackupRBAC() | Go"
slug: /go/go/Authentication-BackupRBAC
sidebar_label: "BackupRBAC()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会创建 RBAC 元数据的完整备份，包括用户、角色、授权和权限组。 | Go"
type: docx
token: IXV9dcjNHoDBgXx5jJucsAbYnPd
sidebar_position: 2
keywords: 
  - AI 幻觉
  - AI Agent
  - 语义搜索
  - 异常检测
  - Zilliz
  - Zilliz Cloud
  - 云
  - BackupRBAC
  - gov230
displayed_sidebar: goSidebar

---

# BackupRBAC()

此操作会创建 RBAC 元数据的完整备份，包括用户、角色、授权和权限组。

```go
func (c *Client) BackupRBAC(ctx context.Context, option BackupRBACOption, callOptions ...grpc.CallOption) (*entity.RBACMeta, error)
```

**返回类型：**

*\*[Entity.RBACMeta](./Authentication-RBACMeta), error*

**返回：**

完整 RBAC 元数据快照，包括用户、角色、授权和权限组。如果操作失败，则返回错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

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
