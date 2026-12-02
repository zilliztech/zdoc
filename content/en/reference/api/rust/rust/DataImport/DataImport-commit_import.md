---
title: "commit_import() | Rust"
slug: /rust/rust/DataImport-commit_import
sidebar_label: "commit_import()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Commits a bulk-import job after all its data files have been uploaded and flushed. | Rust"
type: origin
token: shared-DataImport-commit_import
displayed_sidebar: rustSidebar

---

# commit_import()

Commits a bulk-import job after all its data files have been uploaded and flushed.

```rust
pub async fn commit_import(&self, request: DescribeImportRequest) -> Result<BulkImportResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database that holds the collection.

- `job_id: String`

    ID of the import job to commit. Required.

- `cluster_id: String`

    **Zilliz Cloud only.** Cluster ID of the target deployment. Cannot be combined with `project_id` and `region_id`.

- `project_id: String`

    **Zilliz Cloud only.** Project ID of the target deployment. Must be specified together with `region_id`.

- `region_id: String`

    **Zilliz Cloud only.** Region ID of the target deployment. Must be specified together with `project_id`.

**RETURN TYPE:**

*Result\<BulkImportResponse\>*

**RETURNS:**

A **[BulkImportResponse](./DataImport-BulkImportResponse)** object containing the bulk-import endpoint response. Returns an `Error` if the operation fails. See [BulkImportResponse](./DataImport-BulkImportResponse) for its methods.

## Example\{#example}

```rust
let request = DescribeImportRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.commit_import(request).await?;
```
