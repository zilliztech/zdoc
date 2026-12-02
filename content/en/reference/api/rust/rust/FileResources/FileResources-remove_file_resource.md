---
title: "remove_file_resource() | Rust"
slug: /rust/rust/FileResources-remove_file_resource
sidebar_label: "remove_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes a registered file resource. | Rust"
type: origin
token: shared-FileResources-remove_file_resource
displayed_sidebar: rustSidebar

---

# remove_file_resource()

Removes a registered file resource.

```rust
pub async fn remove_file_resource(
    &self,
    request: RemoveFileResourceRequest,
) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
```

**REQUEST FIELDS:**

- `name: String`

    Name of the resource to remove. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or `Error` on failure.

## Example\{#example}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
client.remove_file_resource(request).await?;
```
