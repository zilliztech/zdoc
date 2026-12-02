---
title: "BulkImport | Rust"
slug: /rust/rust/DataImport-BulkImport
sidebar_label: "BulkImport"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`BulkImport` 结构体是用于 Milvus 批量导入 REST Endpoint 的异步客户端。使用 `BulkImport::new()` 创建一个实例，然后使用其方法创建、提交或中止导入任务；列出任务并监控进度。创建操作也称为批量导入。 | Rust"
type: origin
token: shared-DataImport-BulkImport
displayed_sidebar: rustSidebar

---

# BulkImport

`BulkImport` 结构体是用于 Milvus 批量导入 REST Endpoint 的异步客户端。使用 `BulkImport::new()` 创建一个实例，然后使用其方法创建、提交或中止导入任务；列出任务并监控进度。创建操作也称为批量导入。

```rust
pub struct BulkImport
```

## 构造函数\{#constructor}

根据给定配置构造一个批量导入 REST 客户端。

```rust
pub fn new(config: &BulkImportConfig) -> Result<Self>
```

**参数：**

- `config: &BulkImportConfig`

    批量导入 REST 客户端的连接设置。`url` 必须是一个有效的 `http` 或 `https` URL，且包含主机，不包含查询字符串或片段。TLS 相关字段会一起校验。

**返回类型：**

*Result\<BulkImport\>*

**返回：**

成功时返回一个 `BulkImport` 客户端；配置无效时返回 `Error`。

## BulkImportConfig\{#bulkimportconfig}

批量导入 REST 客户端的连接设置。

```rust
pub struct BulkImportConfig
```

**参数：**

- `url: String`

    Milvus 批量导入 REST Endpoint 的基础 URL。必需。

- `api_key: String`

    在 `Authorization` 标头中作为 `Bearer` token 发送的 API key。

- `timeout: Duration`

    每个 HTTP 请求的总超时时间。时长为零会禁用客户端请求超时。该值默认为 20 秒。

- `verify_tls: bool`

    是否验证服务器的 TLS 证书。该值默认为 `true`。

- `ca_certificate_path: Option<PathBuf>`

    用于验证服务器的 PEM CA 证书路径。不能与已禁用的 TLS 验证组合使用。

- `client_identity_path: Option<PathBuf>`

    包含客户端证书和私钥的单个 PEM 文件路径。不能与单独的客户端证书路径或私钥路径组合使用。

- `client_certificate_path: Option<PathBuf>`

    要与 `client_private_key_path` 一起使用的 PEM 客户端证书路径。

- `client_private_key_path: Option<PathBuf>`

    要与 `client_certificate_path` 一起使用的 PEM 客户端私钥路径。

## 方法\{#methods}

### BulkImport()\{#bulkimport}

创建一个批量导入任务。

```rust
pub async fn bulk_import(&self, request: BulkImportRequest) -> Result<BulkImportResponse>
```

该请求只能选择一种导入模式：使用 `files` 的开源 Milvus、使用 `object_urls`（或已弃用的单数形式 `object_url`）的 Zilliz Cloud 对象存储，或使用 `volume_name` 和 `data_paths` 的 Zilliz Cloud 存储卷。

**请求字段：**

- `database_name: String`

    存放该 Collection 的 Database 名称。

- `collection_name: String`

    目标 Collection 的名称。必需。

- `partition_name: String`

    目标 Partition 的名称。

- `files: Vec<Vec<String>>`

    开源 Milvus 部署可见的本地路径或对象存储路径，按导入分组。

- `object_url: String`

    **仅 Zilliz Cloud。**已弃用的单数对象 URL。优先使用 `object_urls`。

- `object_urls: Vec<Vec<String>>`

    **仅 Zilliz Cloud。**要导入文件的对象 URL，按导入分组。

- `cluster_id: String`

    **仅 Zilliz Cloud。**目标部署的集群 ID。当连接的部署就是目标部署时可选。不能与 `project_id` 和 `region_id` 组合使用。

- `project_id: String`

    **仅 Zilliz Cloud。**目标部署的项目 ID。必须与 `region_id` 一起指定，作为 `cluster_id` 的替代方案。

- `region_id: String`

    **仅 Zilliz Cloud。**目标部署的区域 ID。必须与 `project_id` 一起指定，作为 `cluster_id` 的替代方案。

- `access_key: String`

    **仅 Zilliz Cloud。**用于通过对象 URL 导入的对象存储访问密钥。必须与 `secret_key` 一起指定。

- `secret_key: String`

    **仅 Zilliz Cloud。**用于通过对象 URL 导入的对象存储私有密钥。必须与 `access_key` 一起指定。

- `token: String`

    **仅 Zilliz Cloud。**用于通过对象 URL 导入的对象存储会话令牌。

- `volume_name: String`

    **仅 Zilliz Cloud。**存储卷名称，使用存储卷导入时必需。

- `data_paths: Vec<Vec<String>>`

    **仅 Zilliz Cloud。**要导入的存储卷内数据路径，按导入分组。

- `options: HashMap<String, Value>`

    其他导入选项，例如 `auto_commit`。使用 `rls_principal()` 和 `skip_rls()` 为导入到启用 RLS 的 Collection 填充行级安全选项。

    该请求为这两个选项公开了 `rls_principal()` 和 `should_skip_rls()` 访问器。

**返回类型：**

*Result\<BulkImportResponse\>*

**返回：**

包含批量导入 Endpoint 响应的 **[BulkImportResponse](./DataImport-BulkImportResponse)** 对象。如果操作失败，则返回 `Error`。有关其方法，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

### ListImportJobs()\{#listimportjobs}

列出目标部署可见的批量导入任务。

```rust
pub async fn list_import_jobs(&self, request: ListImportJobsRequest) -> Result<BulkImportResponse>
```

有关请求字段、响应内容和示例，请参见 [list_import_jobs](./DataImport-list_import_jobs)。

### GetImportProgress()\{#getimportprogress}

获取一个批量导入任务的当前状态和进度。

```rust
pub async fn get_import_progress(&self, request: GetImportProgressRequest) -> Result<BulkImportResponse>
```

`DescribeImportRequest` 是 `GetImportProgressRequest` 的别名。有关请求字段、响应内容和示例，请参见 [get_import_progress](./DataImport-get_import_progress)。

### CommitImport()\{#commitimport}

在其所有数据文件均已上传并刷写后提交批量导入任务。

```rust
pub async fn commit_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

有关请求字段、响应内容和示例，请参见 [commit_import](./DataImport-commit_import)。

### AbortImport()\{#abortimport}

中止一个批量导入任务。

```rust
pub async fn abort_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

有关请求字段、响应内容和示例，请参见 [abort_import](./DataImport-abort_import)。

## 示例\{#example}

```rust
let bulk = BulkImport::new(
    &BulkImportConfig::new()
        .url("YOUR_CLUSTER_ENDPOINT")
        .api_key("YOUR_CLUSTER_TOKEN"),
)?;
```
