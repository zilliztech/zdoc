---
title: "get_import_progress() | Rust"
slug: /rust/rust/DataImport-get_import_progress
sidebar_label: "get_import_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "获取一个批量导入作业的当前状态和进度。 | Rust"
type: origin
token: shared-DataImport-get_import_progress
displayed_sidebar: rustSidebar

---

# get_import_progress()

获取一个批量导入作业的当前状态和进度。

`DescribeImportRequest` 是 `GetImportProgressRequest` 的别名；将其与 [CommitImport](./DataImport-commit_import) 和 [AbortImport](./DataImport-abort_import) 一起使用，以描述正在最终确定的同一个作业。

```rust
pub async fn get_import_progress(&self, request: GetImportProgressRequest) -> Result<BulkImportResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
```

**请求字段：**

- `database_name: String`

    包含该 Collection 的 Database 的名称。

- `job_id: String`

    导入作业的 ID。必填。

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
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.get_import_progress(request).await?;
println!("state: {:?}, progress: {:?}", resp.state(), resp.progress());
```
