---
title: "list_refresh_external_collection_jobs() | Rust"
slug: /rust/rust/Management-list_refresh_external_collection_jobs
sidebar_label: "list_refresh_external_collection_jobs()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists refresh-external-collection jobs for a collection, or for the whole database when the collection name is omitted. | Rust"
type: origin
token: shared-Management-list_refresh_external_collection_jobs
displayed_sidebar: rustSidebar

---

# list_refresh_external_collection_jobs()

Lists refresh-external-collection jobs for a collection, or for the whole database when the collection name is omitted.

```rust
pub async fn list_refresh_external_collection_jobs(&self, request: ListRefreshExternalCollectionJobsRequest) -> Result<ListRefreshExternalCollectionJobsResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection whose refresh jobs are listed. When empty, refresh jobs of all collections in the database are returned.

**RETURN TYPE:**

*Result\<ListRefreshExternalCollectionJobsResponse\>*

**RETURNS:**

A **ListRefreshExternalCollectionJobsResponse** containing the refresh jobs. Returns an `Error` if the operation fails.

```rust
ListRefreshExternalCollectionJobsResponse
    jobs() // -> &[RefreshExternalCollectionJobInfo]
```

**METHODS:**

<NextChannel action="exclude">

- `jobs()` (*&[RefreshExternalCollectionJobInfo]*) -

    The refresh jobs. See [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo).

</NextChannel>

<NextChannel action="include">

- `jobs()` (*&[RefreshExternalCollectionJobInfo]*)

    The refresh jobs. See [RefreshExternalCollectionJobInfo](./Management-RefreshExternalCollectionJobInfo).

</NextChannel>

## Example\{#example}

```rust
let request = ListRefreshExternalCollectionJobsRequest::builder()
    .collection_name("books")
    .build()?;
let resp = client.list_refresh_external_collection_jobs(request).await?;
for job in resp.jobs() {
    println!("job {}: {:?}", job.get_job_id(), job.get_state());
}
```
