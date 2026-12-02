---
title: "list_import_jobs() | Rust"
slug: /rust/rust/DataImport-list_import_jobs
sidebar_label: "list_import_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "列出对目标部署可见的批量导入作业。 | Rust"
type: origin
token: shared-DataImport-list_import_jobs
displayed_sidebar: rustSidebar

---

# list_import_jobs()

列出对目标部署可见的批量导入作业。

```rust
pub async fn list_import_jobs(&self, request: ListImportJobsRequest) -> Result<BulkImportResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .page_size(10)
    .current_page(1)
    .build()?;
```

**参数：**

- `database_name: String`

    包含该 Collection 的 Database 名称。

- `collection_name: String`

    用于筛选作业的 Collection 名称。

- `cluster_id: String`

    **仅限 Zilliz Cloud。** 目标部署的集群 ID。不能与 `project_id` 和 `region_id` 同时使用。

- `project_id: String`

    **仅限 Zilliz Cloud。** 目标部署的项目 ID。必须与 `region_id` 一起指定。

- `region_id: String`

    **仅限 Zilliz Cloud。** 目标部署的区域 ID。必须与 `project_id` 一起指定。

- `page_size: u32`

    每页的作业数。必须大于 0。该值默认为 `10`。

- `current_page: u32`

    要返回的页码，从 `1` 开始。必须大于 0。该值默认为 `1`。

**返回类型：**

*Result\<BulkImportResponse\>*

**返回：**

包含批量导入 Endpoint 响应的 **[BulkImportResponse](./DataImport-BulkImportResponse)** 对象。如果操作失败，则返回 `Error`。有关其方法，请参见 [BulkImportResponse](./DataImport-BulkImportResponse)。

## 示例\{#example}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = bulk.list_import_jobs(request).await?;
```
