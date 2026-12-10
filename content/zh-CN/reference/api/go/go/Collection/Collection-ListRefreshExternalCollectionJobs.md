---
title: "ListRefreshExternalCollectionJobs() | Go"
slug: /go/go/Collection-ListRefreshExternalCollectionJobs
sidebar_label: "ListRefreshExternalCollectionJobs()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会列出所有或指定 Collection 的外部 Collection 刷新任务。 | Go"
type: docx
token: KTeqdqUI2o3YO1xg3EXcJqGcnbe
sidebar_position: 32
keywords: 
  - 向量 Database 的工作原理
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListRefreshExternalCollectionJobs()
  - gov230
displayed_sidebar: goSidebar

---

# ListRefreshExternalCollectionJobs()

此操作会列出所有或指定 Collection 的外部 Collection 刷新任务。

```go
func (c *Client) ListRefreshExternalCollectionJobs(ctx context.Context, option ListRefreshExternalCollectionJobsOption, callOptions ...grpc.CallOption) ([]*entity.RefreshExternalCollectionJobInfo, error)
```

## 请求语法\{#request-syntax}

```go
option := client.NewListRefreshExternalCollectionJobsOption(collectionName)

result, err := client.ListRefreshExternalCollectionJobs(option)
```

**参数：**

- **collectionName** （*string*） -

    目标 Collection 的名称。如果未指定此参数，则会列出所有外部 Collection 的刷新任务。

**返回类型：**

*[]*[Entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo), error*

**返回：**

返回由 [Entity.RefreshExternalCollectionJobInfo](./Collection-RefreshExternalCollectionJobInfo) 结构体组成的 Entity 列表，其中每个 Entity 记录一个外部 Collection 刷新任务的详细信息。

**异常：**

- **error**

    检查 `err != nil` 以获取失败详情。

## 示例\{#example}

```go
// List refresh jobs of a specified collection
option := client.NewListRefreshExternalCollectionJobsOption("test_collection")

result, err = client.ListRefreshExternalCollectionJobs(option)
```
