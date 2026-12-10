---
title: "GetImportProgress() | Go"
slug: /go/go/DataImport-GetImportProgress
sidebar_label: "GetImportProgress()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful API 检索单个批量导入任务的详细进度。您可以使用它轮询由 `BulkImport()` 提交的任务，直到其 `State` 达到 `Completed` 或 `Failed`。响应包含整体进度、已导入/expected 总行数、文件大小以及每个文件的进度详情。 | Go"
type: docx
token: XwEZdXtExoaU4IxWu4yc6HiQnph
sidebar_position: 4
keywords: 
  - 大语言模型
  - 向量化
  - k 近邻算法
  - ANNS
  - zilliz
  - zilliz cloud
  - 云
  - GetImportProgress
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# GetImportProgress()

此函数通过 RESTful API 检索单个批量导入任务的详细进度。您可以使用它轮询由 `BulkImport()` 提交的任务，直到其 `State` 达到 `Completed` 或 `Failed`。响应包含整体进度、已导入/expected 总行数、文件大小以及每个文件的进度详情。

<Admonition type="info" icon="📘" title="Notes">

`GetImportProgress()` 是 `github.com/milvus-io/milvus/client/v3/bulkwriter` 中的包级函数。它调用 REST Endpoint `/v2/vectordb/jobs/import/describe`，并同时适用于 Milvus 开源集群（使用 `NewGetImportProgressOption`）和 Zilliz Cloud（使用 `NewCloudGetImportProgressOption`）。

</Admonition>

```go
func GetImportProgress(ctx context.Context, option *GetImportProgressOption) (*GetImportProgressResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := bulkwriter.NewGetImportProgressOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.GetImportProgress(ctx, option)
```

**参数：**

- **ctx** (*context.Context*)
用于取消和设置截止时间的上下文。HTTP 请求会继承此上下文，因此取消该上下文会中止正在进行的调用。

- **option** (*GetImportProgressOption*)
使用 `NewGetImportProgressOption()` 为自托管 Milvus 创建的进度选项，或使用 `NewCloudGetImportProgressOption()` 为 Zilliz Cloud 创建的进度选项。需要提供 `BulkImport()` 返回的任务 ID。必填。

```go
type GetImportProgressOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** (*string*)
Milvus 或 Zilliz Cloud 集群的基础 URL。请勿包含路径；此函数会自动附加 `/v2/vectordb/jobs/import/describe`。

- **JobID** (*string*)
要检查的导入任务的唯一标识符。请传入 `BulkImport()` 返回的值。必填。

- **ClusterID** (*string*)
Zilliz Cloud 集群 ID。可选；仅用于云端导入。

- **APIKey** (*string*)
作为 `Bearer` 标头发送的授权令牌。可选；当服务器强制执行基于令牌的身份验证时为必填项。

**构建器方法：**

- `WithAPIKey(key string)`

    设置作为 `Bearer` 标头发送的授权令牌。

**构造函数：**

- `NewGetImportProgressOption(uri string, jobID string)`
为自托管 Milvus 集群创建 GetImportProgressOption。

- `NewCloudGetImportProgressOption(uri string, jobID string, apiKey string, clusterID string)`
为 Zilliz Cloud 集群创建 GetImportProgressOption，并预先填充 `APIKey` 和 `ClusterID`。

**返回类型：**

*\*GetImportProgressResponse, error*

**返回：**

此类表示 `GetImportProgress()` 包函数返回的响应。它嵌入 `ResponseBase`，并通过 `ImportProgressData` 公开详细的进度载荷，后者同时包含整体任务统计信息和每个文件的 `Details` 切片。

```go
type GetImportProgressResponse struct {
    ResponseBase
    Data *ImportProgressData `json:"data"`
}

type ImportProgressData struct {
    CollectionName string                  `json:"collectionName"`
    JobID          string                  `json:"jobId"`
    CompleteTime   string                  `json:"completeTime"`
    State          string                  `json:"state"`
    Progress       int64                   `json:"progress"`
    ImportedRows   int64                   `json:"importedRows"`
    TotalRows      int64                   `json:"totalRows"`
    Reason         string                  `json:"reason"`
    FileSize       int64                   `json:"fileSize"`
    Details        []*ImportProgressDetail `json:"details"`
}

type ImportProgressDetail struct {
    FileName     string `json:"fileName"`
    FileSize     int64  `json:"fileSize"`
    Progress     int64  `json:"progress"`
    CompleteTime string `json:"completeTime"`
    State        string `json:"state"`
    ImportedRows int64  `json:"importedRows"`
    TotalRows    int64  `json:"totalRows"`
}
```

**参数：**

- **Status** (*int*)
继承自 `ResponseBase`。值为 `0` 表示成功。

- **Message** (*string*)
继承自 `ResponseBase`。当 `Status` 非零时为错误描述。

- **Data** (*\*ImportProgressData*)
所请求任务的进度载荷。

**ImportProgressData 字段：**

- **CollectionName** (*string*)
任务所针对的 Collection。

- **JobID** (*string*)
导入任务的唯一标识符。

- **State** (*string*)
当前任务状态。常见值包括 `Pending`、`Importing`、`Completed` 和 `Failed`。

- **Progress** (*int64*)
整体完成百分比，范围为 `[0, 100]`。

- **ImportedRows** (*int64*)
已导入到 Collection 中的行数。

- **TotalRows** (*int64*)
所有源文件的预期总行数。

- **FileSize** (*int64*)
所有源文件的总大小，以字节为单位。

- **CompleteTime** (*string*)
任务完成时间戳；在任务达到终止状态之前为空。

- **Reason** (*string*)
当 `State == "Failed"` 时的失败原因；否则为空。

- **Details** (*[]\ImportProgressDetail*)
每个文件的进度条目，其结构与父级字段相同，每个条目仅涉及一个源文件。

**异常：**

- **error**

    检查 `err != nil` 以获取失败详情。失败情形包括选项格式错误、网络问题、任务 ID 未知或已过期，以及通过响应状态报告的服务器端错误。

## 示例\{#example}

```go
import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
jobID := "453291002847301"

option := bulkwriter.NewGetImportProgressOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

for {
	resp, err := bulkwriter.GetImportProgress(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	fmt.Printf("State=%s Progress=%d%% Rows=%d/%d\n",
		resp.Data.State, resp.Data.Progress, resp.Data.ImportedRows, resp.Data.TotalRows)

	if resp.Data.State == "Completed" || resp.Data.State == "Failed" {
		break
	}
	time.Sleep(2 * time.Second)
}
```
