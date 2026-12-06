---
title: "get_refresh_external_collection_progress() | Rust"
slug: /rust/rust/Management-get_refresh_external_collection_progress
sidebar_label: "get_refresh_external_collection_progress()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Retrieves the state and progress of a refresh-external-collection job. | Rust"
type: origin
token: shared-Management-get_refresh_external_collection_progress
displayed_sidebar: rustSidebar

---

# get_refresh_external_collection_progress()

Retrieves the state and progress of a refresh-external-collection job.

```rust
pub async fn get_refresh_external_collection_progress(&self, request: GetRefreshExternalCollectionProgressRequest) -> Result<GetRefreshExternalCollectionProgressResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
```

**REQUEST FIELDS:**

- `job_id: i64`

    Identifier of the refresh job, as returned by [RefreshExternalCollection](./Management-refresh_external_collection). Must be greater than zero.

**RETURN TYPE:**

*Result\<GetRefreshExternalCollectionProgressResponse\>*

**RETURNS:**

A **GetRefreshExternalCollectionProgressResponse** containing the refresh job information. Returns an `Error` if the operation fails.

```rust
GetRefreshExternalCollectionProgressResponse
    job_info() // -> &RefreshExternalCollectionJobInfo
```

**METHODS:**

<NextChannel action="exclude">

- `job_info()` (*&RefreshExternalCollectionJobInfo*) -

    The refresh job information. See [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo).

</NextChannel>

<NextChannel action="include">

- `job_info()` (*&RefreshExternalCollectionJobInfo*)

    The refresh job information. See [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo).

</NextChannel>

## Example\{#example}

```rust
let request = GetRefreshExternalCollectionProgressRequest::builder()
    .job_id(job_id)
    .build()?;
let resp = client.get_refresh_external_collection_progress(request).await?;
println!("state: {:?}", resp.job_info().get_state());
```
