---
title: "BulkImport() | Go"
slug: /go/go/DataImport-BulkImport
sidebar_label: "BulkImport()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful 导入 API 向 Milvus 或 Zilliz Cloud 集群提交批量导入作业。当您需要加载已暂存到对象存储中的大型数据集，或可通过文件路径列表访问的大型数据集时，请使用此操作。此调用会立即返回作业 ID；请使用 `GetImportProgress()` 跟踪作业进度，并使用 `ListImportJobs()` 列出未完成的作业。 | Go"
type: docx
token: Dgy5deK30oq5pVxoy7lcgt9InPg
sidebar_position: 1
keywords: 
  - 最近邻搜索
  - Agentic RAG
  - RAG LLM 架构
  - 私有 LLM
  - Zilliz
  - Zilliz Cloud
  - 云
  - BulkImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# BulkImport()

此函数通过 RESTful 导入 API 向 Milvus 或 Zilliz Cloud 集群提交批量导入作业。当您需要加载已暂存到对象存储中的大型数据集，或可通过文件路径列表访问的大型数据集时，请使用此函数。此调用会立即返回作业 ID；请使用 `GetImportProgress()` 跟踪作业进度，并使用 `ListImportJobs()` 列出未完成的作业。

<Admonition type="info" icon="📘" title="Notes">

`BulkImport()` 是 `github.com/milvus-io/milvus/client/v3/bulkwriter` 中的包级函数，而不是 `*milvusclient.Client` 上的方法。它直接使用 REST `/v2/vectordb/jobs/import/create` Endpoint，因此既适用于 Milvus 开源集群（使用 `NewBulkImportOption`），也适用于 Zilliz Cloud（使用 `NewCloudBulkImportOption`）。

</Admonition>

```go
func BulkImport(ctx context.Context, option *BulkImportOption) (*BulkImportResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := bulkwriter.NewBulkImportOption(uri, collectionName, files).
    WithPartition(partitionName).
    WithAPIKey(apiKey)

resp, err := bulkwriter.BulkImport(ctx, option)
```

**参数：**

- **ctx**（*context.Context*）
用于取消和设置截止时间的上下文。HTTP 请求会继承此上下文，因此取消该上下文会中止进行中的调用。

- **option**（*BulkImportOption*）
使用 `NewBulkImportOption()`（适用于自托管 Milvus）或 `NewCloudBulkImportOption()`（适用于 Zilliz Cloud）创建的完整导入选项。必需。

```go
type BulkImportOption struct {
    URL            string
    CollectionName string
    Files          [][]string
    PartitionName  string
    APIKey         string
    ObjectURL      string
    ClusterID      string
    AccessKey      string
    SecretKey      string
    Options        map[string]string
}
```

- **URL**（*string*）
Milvus 或 Zilliz Cloud 集群的基础 URL。请勿包含路径；此函数会自动追加 `/v2/vectordb/jobs/import/create`。

- **CollectionName**（*string*）
目标 Collection 的名称。必需。

- **Files**（*[][]string*）
要导入的文件路径列表。每个内部切片表示一批将一起导入的文件。与 `NewBulkImportOption()` 一起使用。对云端导入可选。

- **PartitionName**（*string*）
Collection 内的目标 Partition。可选；如果省略，数据将写入默认 Partition。

- **APIKey**（*string*）
作为 `Bearer` 头发送的授权令牌。可选；当服务器强制实施基于令牌的身份验证时，必需。

- **ObjectURL**（*string*）
用于云端导入的 S3 或兼容对象 URL。与 `NewCloudBulkImportOption()` 一起使用。可选。

- **ClusterID**（*string*）
Zilliz Cloud 集群 ID。与 `NewCloudBulkImportOption()` 一起使用。可选。

- **AccessKey**（*string*）
对象存储的访问密钥。可选。

- **SecretKey**（*string*）
对象存储的私有密钥。可选。

- **Options**（*map[string]string*）
转发到导入 API 的额外键值参数。使用 `WithOption()` 添加条目。

**构建器方法：**

- `WithPartition(partitionName string)`
设置导入数据的目标 Partition。

- `WithAPIKey(key string)`
设置作为 `Bearer` 头发送的授权令牌。

- `WithOption(key, value string)`
向请求负载中添加一个额外的键值参数。多次调用可添加更多条目。

**构造函数：**

- `NewBulkImportOption(uri string, collectionName string, files [][]string)`
为自托管 Milvus 集群创建 BulkImportOption。`files` 参数是一个批次列表，其中每个批次都是一个文件路径切片。

- `NewCloudBulkImportOption(uri string, collectionName string, apiKey string, objectURL string, clusterID string, accessKey string, secretKey string)`
为 Zilliz Cloud 集群创建 BulkImportOption。使用 `ObjectURL` 而非 `Files` 访问云端对象存储。

**返回类型：**

*\*BulkImportResponse, error*

**返回：**

此类表示 `BulkImport()` 包级函数返回的响应。它内嵌 `ResponseBase` 以提供通用的 `Status` 和 `Message` 字段，并在 `Data.JobID` 下公开所分配的导入作业 ID。在读取 `Data` 之前，请使用内嵌的 `CheckStatus()` 方法验证调用是否成功。

```go
type BulkImportResponse struct {
    ResponseBase
    Data struct {
        JobID string `json:"jobId"`
    } `json:"data"`
}
```

**参数：**

- **Status**（*int*）
继承自 `ResponseBase`。值为 `0` 表示成功；任何其他值表示错误。

- **Message**（*string*）
继承自 `ResponseBase`。当 `Status` 不为 0 时，为可供用户阅读的错误描述。

- **Data.JobID**（*string*）
分配给已提交批量导入作业的唯一标识符。将其传递给 `GetImportProgress()` 以跟踪完成情况。

**方法：**

- `CheckStatus()`

    验证响应状态。当 `Status == 0` 时返回 nil；否则返回包含 `Status` 和 `Message` 的格式化错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。常见失败包括格式错误的选项负载、网络错误、身份验证被拒绝（当 `WithAPIKey` 设置不正确时），以及通过响应状态返回的服务器端验证错误。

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
files := [][]string{
	{"data/part_001.json"},
	{"data/part_002.json"},
}

option := bulkwriter.NewBulkImportOption(milvusAddr, collectionName, files).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.BulkImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

fmt.Println(resp.Data.JobID)
```
