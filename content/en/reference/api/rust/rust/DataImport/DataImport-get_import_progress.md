---
title: "get_import_progress() | Rust"
slug: /rust/rust/DataImport-get_import_progress
sidebar_label: "get_import_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Gets the current state and progress of one bulk-import job. | Rust"
type: origin
token: shared-DataImport-get_import_progress
displayed_sidebar: rustSidebar

---

# get_import_progress()

Gets the current state and progress of one bulk-import job.

`DescribeImportRequest` is an alias for `GetImportProgressRequest`; use it with [CommitImport](./DataImport-commit_import) and [AbortImport](./DataImport-abort_import) to describe the same job being finalized.

```rust
pub async fn get_import_progress(&self, request: GetImportProgressRequest) -> Result<BulkImportResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: String`

    Name of the database that holds the collection.

- `job_id: String`

    ID of the import job. Required.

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
let request = GetImportProgressRequest::builder()
    .job_id("job-1")
    .build()?;
let resp = bulk.get_import_progress(request).await?;
println!("state: {:?}, progress: {:?}", resp.state(), resp.progress());
```
