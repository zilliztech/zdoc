---
title: "ListImportJobs() | Go"
slug: /go/go/DataImport-ListImportJobs
sidebar_label: "ListImportJobs()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful API 列出指定 Collection 的批量导入作业。可用于监控尚未完成和已完成的导入作业、分页浏览作业历史，或按 Collection 名称筛选。响应中的每条记录都包含作业 ID、当前状态、进度百分比以及任何失败原因。 | Go"
type: docx
token: IgHEdnojtokdftxqWfrckpZ1nCg
sidebar_position: 7
keywords: 
  - Milvus 如何运作
  - Zilliz 向量 Database
  - Zilliz Database
  - 非结构化数据
  - zilliz
  - Zilliz Cloud
  - 云
  - ListImportJobs
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# ListImportJobs()

此函数通过 RESTful API 列出指定 Collection 的批量导入作业。您可以使用它监控尚未完成和已完成的导入作业、分页浏览作业历史，或按 Collection 名称筛选。响应中的每条记录都包含作业 ID、当前状态、进度百分比以及任何失败原因。

<Admonition type="info" icon="📘" title="Notes">

`ListImportJobs()` 是 `github.com/milvus-io/milvus/client/v3/bulkwriter` 中的包级函数。它会调用 REST `/v2/vectordb/jobs/import/list` Endpoint，并且适用于 Milvus 开源集群和 Zilliz Cloud。

</Admonition>

```go
func ListImportJobs(ctx context.Context, option *ListImportJobsOption) (*ListImportJobsResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := bulkwriter.NewListImportJobsOption(uri, collectionName).
    WithAPIKey(apiKey).
    WithPageSize(pageSize).
    WithCurrentPage(currentPage)

resp, err := bulkwriter.ListImportJobs(ctx, option)
```

**参数：**

- **ctx** （*context.Context*）
用于取消和截止时间的上下文。HTTP 请求会继承此上下文，因此取消它会中止正在进行的调用。

- **option** （*ListImportJobsOption*）
使用 `NewListImportJobsOption()` 创建的列表选项。如果未通过 `WithCurrentPage()` 或 `WithPageSize()` 修改，则默认为 `CurrentPage: 1, PageSize: 10`。该参数为必需项。

```go
type ListImportJobsOption struct {
    URL            string
    CollectionName string
    ClusterID      string
    APIKey         string
    PageSize       int
    CurrentPage    int
}
```

- **URL** （*string*）
Milvus 或 Zilliz Cloud 集群的基础 URL。请勿包含路径；该函数会自动追加 `/v2/vectordb/jobs/import/list`。

- **CollectionName** （*string*）
应列出其导入作业的 Collection 的名称。该参数为必需项。

- **ClusterID** （*string*）
Zilliz Cloud 集群 ID。可选；仅用于云端导入。

- **APIKey** （*string*）
作为 `Bearer` 请求头发送的授权令牌。可选；当服务器强制实施基于令牌的身份验证时，该参数为必需项。

- **PageSize** （*int*）
每页返回的作业数。该值默认为 `10`。使用 `WithPageSize()` 覆盖此值。

- **CurrentPage** （*int*）
页索引，从 `1` 开始。该值默认为 `1`。使用 `WithCurrentPage()` 覆盖此值。

**构建器方法：**

- `WithAPIKey(key string)`
设置作为 `Bearer` 请求头发送的授权令牌。

- `WithPageSize(pageSize int)`
设置每页返回的作业数。

- `WithCurrentPage(currentPage int)`
设置页索引，从 `1` 开始。

**构造函数：**

- `NewListImportJobsOption(uri string, collectionName string)`

    创建一个使用合理默认值的 ListImportJobsOption（`CurrentPage: 1, PageSize: 10`）。

**返回类型：**

*\*ListImportJobsResponse, error*

**返回：**

此类表示 `ListImportJobs()` 包函数返回的响应。它嵌入 `ResponseBase` 以提供状态字段，并通过嵌套的 `ListImportJobData` 结构体公开分页作业列表。`Data.Records` 中的每个条目都是一个 `ImportJobRecord`，用于描述一个批量导入作业。

```go
type ListImportJobsResponse struct {
    ResponseBase
    Data *ListImportJobData \`json:"data"\`
}

type ListImportJobData struct {
    Records []*ImportJobRecord \`json:"records"\`
}

type ImportJobRecord struct {
    JobID          string \`json:"jobId"\`
    CollectionName string \`json:"collectionName"\`
    State          string \`json:"state"\`
    Progress       int64  \`json:"progress"\`
    Reason         string \`json:"reason"\`
}
```

**参数：**

- **Status** （*int*）
继承自 `ResponseBase`。值为 `0` 表示成功。

- **Message** （*string*）
继承自 `ResponseBase`。当 `Status` 非零时为错误描述。

- **Data.Records** （*[]\*ImportJobRecord*）
当前页返回的作业记录切片。当没有作业匹配筛选条件时，该值可能为空。

**ImportJobRecord 字段：**

- **JobID** （*string*）
导入作业的唯一标识符。

- **CollectionName** （*string*）
该作业面向的 Collection。

- **State** （*string*）
当前作业状态。常见值包括 `Pending`、`Importing`、`Completed` 和 `Failed`。

- **Progress** （*int64*）
完成百分比，范围为 `[0, 100]`。

- **Reason** （*string*）
当 `State == "Failed"` 时的失败原因；否则为空。

**异常：**

- **error**

    检查 `err != nil` 以获取失败详情。失败包括格式错误的选项、网络问题、身份验证错误，以及通过响应状态报告的服务器端错误。

## 示例\{#example}

```go
import (
	"context"
	"fmt"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
collectionName := "quick_setup"

option := bulkwriter.NewListImportJobsOption(milvusAddr, collectionName).
	WithAPIKey("YOUR_CLUSTER_TOKEN").
	WithPageSize(20).
	WithCurrentPage(1)

resp, err := bulkwriter.ListImportJobs(ctx, option)
if err != nil {
	log.Fatal(err)
}

for _, job := range resp.Data.Records {
	fmt.Printf("%s\t%s\t%d%%\n", job.JobID, job.State, job.Progress)
}
```
