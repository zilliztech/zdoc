---
title: "drop_collection_properties() | Rust"
slug: /rust/rust/Collections-drop_collection_properties
sidebar_label: "drop_collection_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Removes properties from a collection. | Rust"
type: origin
token: shared-Collections-drop_collection_properties
displayed_sidebar: rustSidebar

---

# drop_collection_properties()

Removes properties from a collection.

```rust
pub async fn drop_collection_properties(&self, request: DropCollectionPropertiesRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to alter. Required.

- `property_keys: HashSet<String>`

    Keys of the properties to remove. At least one key is required. Use `property_key()` to add one.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
client.drop_collection_properties(request).await?;
```
