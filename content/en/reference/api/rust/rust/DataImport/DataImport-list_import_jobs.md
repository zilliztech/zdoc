---
title: "list_import_jobs() | Rust"
slug: /rust/rust/DataImport-list_import_jobs
sidebar_label: "list_import_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists bulk-import jobs visible to the target deployment. | Rust"
type: origin
token: shared-DataImport-list_import_jobs
displayed_sidebar: rustSidebar

---

# list_import_jobs()

Lists bulk-import jobs visible to the target deployment.

```rust
pub async fn list_import_jobs(&self, request: ListImportJobsRequest) -> Result<BulkImportResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .page_size(10)
    .current_page(1)
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database that holds the collection.

- `collection_name: String`

    Name of the collection to filter jobs by.

- `cluster_id: String`

    **Zilliz Cloud only.** Cluster ID of the target deployment. Cannot be combined with `project_id` and `region_id`.

- `project_id: String`

    **Zilliz Cloud only.** Project ID of the target deployment. Must be specified together with `region_id`.

- `region_id: String`

    **Zilliz Cloud only.** Region ID of the target deployment. Must be specified together with `project_id`.

- `page_size: u32`

    Number of jobs per page. Must be greater than zero. Defaults to `10`.

- `current_page: u32`

    Page number to return, starting from `1`. Must be greater than zero. Defaults to `1`.

**RETURN TYPE:**

*Result\<BulkImportResponse\>*

**RETURNS:**

A **[BulkImportResponse](./DataImport-BulkImportResponse)** object containing the bulk-import endpoint response. Returns an `Error` if the operation fails. See [BulkImportResponse](./DataImport-BulkImportResponse) for its methods.

## Example\{#example}

```rust
let request = ListImportJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = bulk.list_import_jobs(request).await?;
```
