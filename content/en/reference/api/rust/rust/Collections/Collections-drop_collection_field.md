---
title: "drop_collection_field() | Rust"
slug: /rust/rust/Collections-drop_collection_field
sidebar_label: "drop_collection_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Drops a field from a collection. | Rust"
type: origin
token: shared-Collections-drop_collection_field
displayed_sidebar: rustSidebar

---

# drop_collection_field()

Drops a field from a collection.

```rust
pub async fn drop_collection_field(&self, request: DropCollectionFieldRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to alter. Required.

- `field_name: Option<String>`

    Name of the field to drop. Exactly one of `field_name` or `field_id` must be specified. A struct sub-field is dropped with a bracketed `struct[sub]` path, for example `clips[note]`; the parent struct and the child must be C-style identifiers.

- `field_id: Option<i64>`

    ID of the field to drop. Exactly one of `field_name` or `field_id` must be specified.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = DropCollectionFieldRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .build()?;
client.drop_collection_field(request).await?;
```
