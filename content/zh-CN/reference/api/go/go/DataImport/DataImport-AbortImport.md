---
title: "AbortImport() | Go"
slug: /go/go/DataImport-AbortImport
sidebar_label: "AbortImport()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful 导入 API 中止批量导入作业。 | Go"
type: docx
token: MYVqdXiLjoYbB2xQeQHcjrf1nmu
sidebar_position: 10
keywords: 
  - 混合向量搜索
  - 视频去重
  - 视频相似度搜索
  - 向量检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - AbortImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# AbortImport()

此函数通过 RESTful 导入 API 中止批量导入作业。可使用此函数停止进行中的导入作业，并丢弃目前已暂存的数据。

<Admonition type="info" icon="📘" title="Notes">

`AbortImport()` 是 `github.com/milvus-io/milvus/client/v3/bulkwriter` 中的包级函数，而非 `*milvusclient.Client` 上的方法。它直接使用 REST `/v2/vectordb/jobs/import/abort` Endpoint，因此同时适用于 Milvus 开源集群（使用 `NewAbortImportOption`）和 Zilliz Cloud（使用 `NewCloudAbortImportOption`）。

</Admonition>

```go
func AbortImport(ctx context.Context, option *AbortImportOption) (*AbortImportResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := bulkwriter.NewAbortImportOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.AbortImport(ctx, option)
```

**参数：**

- **ctx** （*context.Context*）
用于取消和设置截止时间的上下文。HTTP 请求会继承此上下文，因此取消该上下文会中止进行中的调用。

- **option** （*AbortImportOption*）
使用 `NewAbortImportOption()` 为自托管 Milvus 创建的中止选项，或使用 `NewCloudAbortImportOption()` 为 Zilliz Cloud 创建的中止选项。需要使用 `BulkImport()` 返回的作业 ID。

```go
type AbortImportOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** （*string*）
Milvus 或 Zilliz Cloud 集群的基础 URL。请勿包含路径；该函数会自动附加 `/v2/vectordb/jobs/import/abort`。

- **JobID** （*string*）
要中止的导入作业的唯一标识符。请传入 `BulkImport()` 返回的值。必需。

- **ClusterID** （*string*）
Zilliz Cloud 集群 ID。可选；仅用于云端导入。

- **APIKey** （*string*）
作为 `Bearer` 标头发送的授权令牌。可选；当服务器强制执行基于令牌的身份验证时为必需项。

**构建器方法：**

- `WithAPIKey(key string)`

    设置作为 `Bearer` 标头发送的授权令牌。

**构造函数：**

- `NewAbortImportOption(uri string, jobID string)`
为自托管 Milvus 集群创建 AbortImportOption。

- `NewCloudAbortImportOption(uri string, jobID string, apiKey string, clusterID string)`
为 Zilliz Cloud 集群创建 AbortImportOption，并预先填充 `APIKey` 和 `ClusterID`。

**返回类型：**

*\*AbortImportResponse, error*

**返回：**

此类表示 `AbortImport()` 包级函数返回的响应。它嵌入 `ResponseBase`，以提供通用的 `Status` 和 `Message` 字段。使用嵌入的 `CheckStatus()` 方法验证调用是否成功。

```go
type AbortImportResponse struct {
    ResponseBase
}
```

**参数：**

- **Status** （*int*）
继承自 `ResponseBase`。值为 `0` 表示成功；任何其他值表示错误。

- **Message** （*string*）
继承自 `ResponseBase`。当 `Status` 非零时，提供人类可读的错误描述。

**方法：**

- `CheckStatus()`

    验证响应状态。当 `Status == 0` 时返回 nil；否则返回包含 `Status` 和 `Message` 的格式化错误。

**错误处理：**

- **error**

    检查 `err != nil` 以获取失败详情。常见失败包括选项负载格式错误、网络错误、身份验证被拒绝（当 `WithAPIKey` 设置不正确时），以及通过响应状态暴露的服务器端验证错误。

## 示例\{#example}

```go
import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

ctx, cancel := context.WithCancel(context.Background())
defer cancel()

milvusAddr := "http://YOUR_CLUSTER_ENDPOINT"
jobID := "453291002847301"

option := bulkwriter.NewAbortImportOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.AbortImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

if resp.Status != 0 {
	log.Fatalf("abort import failed: %s", resp.Message)
}
```
