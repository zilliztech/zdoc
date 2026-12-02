---
title: "commit_import() | Rust"
slug: /rust/rust/DataImport-commit_import
sidebar_label: "commit_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在所有数据文件均已上传并刷新后，提交批量导入作业。 | Rust"
type: origin
token: shared-DataImport-commit_import
displayed_sidebar: rustSidebar

---

# commit_import()

在所有数据文件均已上传并刷新后，提交批量导入作业。

```rust
pub async fn commit_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
```

**请求字段：**

- `database_name: String`

    包含该 Collection 的 Database 的名称。

- `job_id: String`

    要提交的导入作业的 ID。必填。

- `cluster_id: String`

    **仅适用于 Zilliz Cloud。** 目标部署的集群 ID。不能与 `project_id` 和 `region_id` 同时使用。

- `project_id: String`

    **仅适用于 Zilliz Cloud。** 目标部署的项目 ID。必须与 `region_id` 一起指定。

- `region_id: String`

    **仅适用于 Zilliz Cloud。** 目标部署的区域 ID。必须与 `project_id` 一起指定。

**返回类型：**

*Result\<BulkImportResponse\>*

**返回：**

包含批量导入 Endpoint 响应的 **[BulkImportResponse](./DataImport-BulkImportResponse)** 对象。如果操作失败，则返回 `Error`。有关其方法，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

## 示例\{#example}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.commit_import(request).await?;
```
