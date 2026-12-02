---
title: "add_file_resource() | Rust"
slug: /rust/rust/FileResources-add_file_resource
sidebar_label: "add_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Registers a named file resource for external-table workflows. | Rust"
type: origin
token: shared-FileResources-add_file_resource
displayed_sidebar: rustSidebar

---

# add_file_resource()

Registers a named file resource for external-table workflows.

```rust
pub async fn add_file_resource(
    &self,
    request: AddFileResourceRequest,
) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
```

**REQUEST FIELDS:**

- `name: String`

    Resource name. Required.

- `path: String`

    File path for the resource. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or `Error` on failure.

## Example\{#example}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
client.add_file_resource(request).await?;
```
