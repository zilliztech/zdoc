---
title: "GetRefreshExternalCollectionProgress() | Go"
slug: /go/go/Collection-GetRefreshExternalCollectionProgress
sidebar_label: "GetRefreshExternalCollectionProgress()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作返回指定外部 Collection 刷新作业的进度。 | Go"
type: docx
token: OTM3db7aroAXAYxrTy4cyVbwnGG
sidebar_position: 31
keywords: 
  - 低成本向量 Database
  - 托管向量 Database
  - Pinecone 向量 Database
  - 音频搜索
  - zilliz
  - zilliz cloud
  - 云
  - GetRefreshExternalCollectionProgress()
  - gov230
displayed_sidebar: goSidebar

---

# GetRefreshExternalCollectionProgress()

此操作返回指定外部 Collection 刷新作业的进度。

```go
func (c *Client) GetRefreshExternalCollectionProgress(ctx context.Context, option GetRefreshExternalCollectionProgressOption, callOptions ...grpc.CallOption) (*entity.RefreshExternalCollectionJobInfo, error)
```

## 请求语法\{#request-syntax}

```go
option := client.NewGetRefreshExternalCollectionProgressOption(jobID)

result, err := client.GetRefreshExternalCollectionProgress(option)
```

**参数：**

- **jobID** （*int64*）

    `refresh_external_collection()` 返回的作业 ID。

**返回类型：**

*&ast;[entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo)*

**返回：**

一个 **Entity** 包中的 **RefreshExternalCollectionJobInfo** 对象，记录指定外部 Collection 刷新作业的详细信息。请参见 [entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo)。

**异常处理：**

- **error**

    请检查 `err != nil` 以了解失败详情。

## 示例\{#example}

```go
refreshResult, err := client.RefreshExternalCollection(ctx,
    client.NewRefreshExternalCollectionOption("test_collection"))

jobID := refreshResult.JobID

for {
    progress, _ := client.GetRefreshExternalCollectionProgress(ctx,
        client.NewGetRefreshExternalCollectionProgressOption(jobID))

    fmt.Printf("State: %s\n", progress.State)

    if progress.State == entity.RefreshStateCompleted {
        fmt.Println("Refresh completed!")
        break
    }
    if progress.State == entity.RefreshStateFailed {
        fmt.Printf("Refresh failed: %s\n", progress.Reason)
        break
    }
    time.Sleep(2 * time.Second)
}
```
