---
title: "CommitImport() | Go"
slug: /go/go/DataImport-CommitImport
sidebar_label: "CommitImport()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful 导入 API 提交批量导入作业。对于先暂存数据、最后再提交的导入模式，可使用此操作，例如当导入作业需要显式执行最终提交后，导入的数据才可查询时。 | Go"
type: docx
token: YimZdGvFVoS8k6xn4yWczFxqnwg
sidebar_position: 13
keywords: 
  - nn 搜索
  - LLM 评估
  - 稀疏与稠密
  - 稠密向量
  - Zilliz
  - Zilliz Cloud
  - 云
  - CommitImport
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# CommitImport()

此函数通过 RESTful 导入 API 提交批量导入作业。对于先暂存数据、最后再提交的导入模式，可使用此函数，例如当导入作业需要显式执行最终提交后，导入的数据才可查询时。

<Admonition type="info" icon="📘" title="Notes">

`CommitImport()` 是 `github.com/milvus-io/milvus/client/v3/bulkwriter` 中的包级函数，而非 `*milvusclient.Client` 上的方法。它直接调用 REST Endpoint `/v2/vectordb/jobs/import/commit`，因此同时适用于 Milvus 开源集群（使用 `NewCommitImportOption`）和 Zilliz Cloud（使用 `NewCloudCommitImportOption`）。

</Admonition>

```go
func CommitImport(ctx context.Context, option *CommitImportOption) (*CommitImportResponse, error)
```

## 请求语法\{#request-syntax}

```go
option := bulkwriter.NewCommitImportOption(uri, jobID).
    WithAPIKey(apiKey)

resp, err := bulkwriter.CommitImport(ctx, option)
```

**参数：**

- **ctx** （*context.Context*）
用于取消和截止时间的上下文。HTTP 请求会继承此上下文，因此取消该上下文会中止正在进行的调用。

- **option** （*CommitImportOption*）
使用 `NewCommitImportOption()` 为自托管 Milvus 创建的提交选项，或使用 `NewCloudCommitImportOption()` 为 Zilliz Cloud 创建的提交选项。需要使用 `BulkImport()` 返回的作业 ID。

```go
type CommitImportOption struct {
    URL       string
    JobID     string
    ClusterID string
    APIKey    string
}
```

- **URL** （*string*）
Milvus 或 Zilliz Cloud 集群的基础 URL。请勿包含路径；该函数会自动追加 `/v2/vectordb/jobs/import/commit`。

- **JobID** （*string*）
要提交的导入作业的唯一标识符。请传入 `BulkImport()` 返回的值。必需。

- **ClusterID** （*string*）
Zilliz Cloud 集群 ID。可选；仅用于云端导入。

- **APIKey** （*string*）
作为 `Bearer` 标头发送的授权令牌。可选；当服务器强制执行基于令牌的身份验证时必须提供。

**构建器方法：**

- `WithAPIKey(key string)`

    设置作为 `Bearer` 标头发送的授权令牌。

**构造函数：**

- `NewCommitImportOption(uri string, jobID string)`
为自托管 Milvus 集群创建 CommitImportOption。

- `NewCloudCommitImportOption(uri string, jobID string, apiKey string, clusterID string)`
为 Zilliz Cloud 集群创建 CommitImportOption，并预先填充 `APIKey` 和 `ClusterID`。

**返回类型：**

*\*CommitImportResponse, error*

**返回：**

此类型表示由 `CommitImport()` 包函数返回的响应。它嵌入 `ResponseBase`，以提供通用的 `Status` 和 `Message` 字段。使用嵌入的 `CheckStatus()` 方法验证调用是否成功。

```go
type CommitImportResponse struct {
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

    检查 `err != nil` 以获取失败详情。常见失败包括选项负载格式错误、网络错误、身份验证被拒绝（未正确设置 `WithAPIKey` 时），以及通过响应状态暴露的服务器端验证错误。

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

option := bulkwriter.NewCommitImportOption(milvusAddr, jobID).
	WithAPIKey("YOUR_CLUSTER_TOKEN")

resp, err := bulkwriter.CommitImport(ctx, option)
if err != nil {
	log.Fatal(err)
}

if resp.Status != 0 {
	log.Fatalf("commit import failed: %s", resp.Message)
}
```
