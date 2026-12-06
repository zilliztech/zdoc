---
title: "list_file_resources() | Rust"
slug: /rust/rust/FileResources-list_file_resources
sidebar_label: "list_file_resources()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Lists all registered file resources. | Rust"
type: origin
token: shared-FileResources-list_file_resources
displayed_sidebar: rustSidebar

---

# list_file_resources()

Lists all registered file resources.

```rust
pub async fn list_file_resources(
    &self,
    request: ListFileResourcesRequest,
) -> Result<ListFileResourcesResponse>
```

## Request Syntax\{#request-syntax}

```rust
let request = ListFileResourcesRequest::builder().build()?;
```

**RETURN TYPE:**

*Result\<ListFileResourcesResponse\>*

**RETURNS:**

A **ListFileResourcesResponse** containing the registered file resources. Returns an `Error` if the operation fails.

```rust
ListFileResourcesResponse
    resources() // -> &[FileResourceInfo]
```

**METHODS:**

<NextChannel action="exclude">

- `resources()` (*&[FileResourceInfo]*) -

    The registered file resources.

    - `get_name()` (*&str*) -

        The name of the file resource.

    - `get_path()` (*&str*) -

        The storage path of the file resource.

</NextChannel>

<NextChannel action="include">

- `resources()` (*&[FileResourceInfo]*)

    The registered file resources.

    - `get_name()` (*&str*)

        The name of the file resource.

    - `get_path()` (*&str*)

        The storage path of the file resource.

</NextChannel>

## Example\{#example}

```rust
let request = ListFileResourcesRequest::builder().build()?;
let resp = client.list_file_resources(request).await?;
for resource in resp.resources() {
    println!("name={}, path={}", resource.get_name(), resource.get_path());
}
```
