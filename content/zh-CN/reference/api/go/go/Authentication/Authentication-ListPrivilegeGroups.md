---
title: "ListPrivilegeGroups() | Go"
slug: /go/go/Authentication-ListPrivilegeGroups
sidebar_label: "ListPrivilegeGroups()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有权限组及其包含的权限。 | Go"
type: docx
token: XbybdCKjgoveJExG4SDcpBjenkg
sidebar_position: 14
keywords: 
  - Chroma 向量 Database
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - zilliz
  - zilliz cloud
  - 云
  - ListPrivilegeGroups
  - gov230
displayed_sidebar: goSidebar

---

# ListPrivilegeGroups()

此操作会列出所有权限组及其包含的权限。

```go
func (c *Client) ListPrivilegeGroups(ctx context.Context, option ListPrivilegeGroupsOption, callOptions ...grpc.CallOption) ([]*entity.PrivilegeGroup, error)
```

**返回类型：**

*[]*[Entity.PrivilegeGroup](./Authentication-PrivilegeGroup), error*

**返回：**

返回权限组列表及其包含的权限。如果操作失败，则返回错误。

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

groups, err := cli.ListPrivilegeGroups(ctx, milvusclient.NewListPrivilegeGroupsOption())
if err != nil {
	// handle error
}
fmt.Println(groups)
```
