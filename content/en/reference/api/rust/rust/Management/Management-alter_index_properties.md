---
title: "alter_index_properties() | Rust"
slug: /rust/rust/Management-alter_index_properties
sidebar_label: "alter_index_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Alters the properties of an existing index. | Rust"
type: origin
token: shared-Management-alter_index_properties
displayed_sidebar: rustSidebar

---

# alter_index_properties()

Alters the properties of an existing index.

```rust
pub async fn alter_index_properties(&self, request: AlterIndexPropertiesRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection that owns the index. Required.

- `index_name: String`

    Name of the index to alter. Required.

- `properties: HashMap<String, String>`

    Properties to set on the index, such as `mmap.enabled`. Use `property()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns `Ok(())` on success, or an `Error` on failure.

## Example\{#example}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
client.alter_index_properties(request).await?;
```
