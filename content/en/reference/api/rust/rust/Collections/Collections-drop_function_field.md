---
title: "drop_function_field() | Rust"
slug: /rust/rust/Collections-drop_function_field
sidebar_label: "drop_function_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a function and its output fields from a collection. | Rust"
type: origin
token: shared-Collections-drop_function_field
displayed_sidebar: rustSidebar

---

# drop_function_field()

Drops a function and its output fields from a collection.

```rust
pub async fn drop_function_field(&self, request: DropFunctionFieldRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection that owns the function. Required.

- `function_name: String`

    Name of the function to drop. Its output fields are dropped together with it. Required.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = DropFunctionFieldRequest::builder()
    .collection_name("books")
    .function_name("bm25_title")
    .build()?;
client.drop_function_field(request).await?;
```
