---
title: "BulkImport()（适用于 Zilliz Cloud） | Go"
slug: /go/go/DataImport-CloudBulkImport
sidebar_label: "BulkImport()（适用于 Zilliz Cloud）"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过 RESTful 导入 API 向 Zilliz Cloud 集群提交批量导入作业，包括云端对象 URL 和存储卷导入源。 | Go"
type: docx
token: shared-DataImport-CloudBulkImport
sidebar_position: 14
keywords: 
  - 批量导入
  - Zilliz Cloud
  - zilliz cloud
  - 云
  - 对象 URL
  - 存储卷导入
  - gov230
displayed_sidebar: goSidebar

---

import Admonition from '@theme/Admonition';

# BulkImport()（适用于 Zilliz Cloud）

通过 RESTful 导入 API 向 Zilliz Cloud 集群提交批量导入作业，包括云端对象 URL 和存储卷导入源。

<Admonition type="info" icon="📘" title="Notes">

此操作及其云选项构建器仅适用于 Zilliz Cloud。开源 Milvus 集群使用 [`BulkImport()`](./DataImport-BulkImport) 搭配 `NewBulkImportOption`。

</Admonition>

```go
func NewCloudBulkImportOption(uri string, collectionName string, apiKey string, objectURL string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func NewCloudBulkImportOptionV2(uri string, collectionName string, apiKey string, objectUrls [][]string, clusterID string, accessKey string, secretKey string) *BulkImportOption

func BulkImport(ctx context.Context, option *BulkImportOption) (*BulkImportResponse, error)
```

**参数：**

- **uri** （*string*）

    **[必需]**

    Zilliz Cloud Endpoint，例如 `https://api.cloud.zilliz.com`。此函数会追加 `/v2/vectordb/jobs/import/create`。

- **collectionName** （*string*）

    **[必需]**

    目标 Collection 的名称。

- **apiKey** （*string*）

    **[必需]**

    作为 `Bearer` token 在 `Authorization` 请求头中发送的 Zilliz Cloud API key。

- **objectUrls** （*[][]string*）

    包含待导入数据的对象 URL。每个内部切片包含单个对象 URL 或文件夹。`NewCloudBulkImportOptionV2` 采用复数形式；`NewCloudBulkImportOption` 采用单个已弃用的 `objectURL` 字符串。

- **clusterID** （*string*）

    接收导入的 Zilliz Cloud 集群 ID。

- **accessKey** （*string*）

    用于对象 URL 导入的对象存储访问密钥。

- **secretKey** （*string*）

    用于对象 URL 导入的对象存储私有密钥。

**云端选项字段：**

- **ObjectURL** （*string*）

    已弃用的单数对象 URL。请优先使用 `ObjectUrls`。

- **ObjectUrls** （*[][]string*）

    复数对象 URL 形式，由 `WithObjectUrls` 或 `NewCloudBulkImportOptionV2` 设置。

- **ClusterID** （*string*）

    目标 Zilliz Cloud 集群 ID。

- **ProjectID** / **RegionID** （*string*）

    Zilliz Cloud 项目 Database 路由字段，由 `WithProjectDatabase(projectID, regionID)` 设置。

- **Token** （*string*）

    短期云端凭据 token，由 `WithToken(token)` 设置。

- **VolumeName** / **DataPaths** （*string* / *[][]string*）

    Zilliz Cloud 存储卷来源及其中的文件或文件夹路径，由 `WithVolumeSource(volumeName, dataPaths...)` 设置。

- **AccessKey** / **SecretKey** （*string*）

    用于对象 URL 导入的对象存储凭据。

- **Options** （*map[string]string*）

    会转发至 REST 请求的预留额外导入选项，由 `WithOption(key, value)` 设置。

**构建器方法：**

- `WithDbName(dbName string) *BulkImportOption`

    设置目标 Database 名称。

- `WithObjectUrls(objectUrls ...[]string) *BulkImportOption`

    设置包含待导入数据的对象 URL。

- `WithVolumeSource(volumeName string, dataPaths ...[]string) *BulkImportOption`

    从 Zilliz Cloud 存储卷导入。每个内部切片包含该存储卷内的一个文件或文件夹路径。

- `WithProjectDatabase(projectID, regionID string) *BulkImportOption`

    设置 Zilliz Cloud 项目 Database 路由字段。

- `WithToken(token string) *BulkImportOption`

    设置短期云端凭据 token。

- `WithAPIKey(key string) *BulkImportOption`

    设置用于 `Authorization: Bearer` 请求头的 API key。

- `WithOption(key, value string) *BulkImportOption`

    添加一个转发至导入 API 的预留额外选项。

## 示例\{#example}

```go
package main

import (
	"context"
	"log"

	"github.com/milvus-io/milvus/client/v3/bulkwriter"
)

func main() {
	ctx := context.Background()
	option := bulkwriter.NewCloudBulkImportOptionV2(
		"https://api.cloud.zilliz.com",
		"my_collection",
		"YOUR_API_KEY",
		[][]string{{"s3://my-bucket/part-0001.parquet"}},
		"YOUR_CLUSTER_ID",
		"YOUR_ACCESS_KEY",
		"YOUR_SECRET_KEY",
	).WithProjectDatabase("YOUR_PROJECT_ID", "YOUR_REGION_ID")

	resp, err := bulkwriter.BulkImport(ctx, option)
	if err != nil {
		log.Fatal(err)
	}
	log.Printf("job id: %s", resp.Data.JobID)
}
```
