---
title: "add_collection_struct_field() | Rust"
slug: /rust/rust/Collections-add_collection_struct_field
sidebar_label: "add_collection_struct_field()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Adds a struct (array-of-structs) field to an existing collection. | Rust"
type: origin
token: shared-Collections-add_collection_struct_field
displayed_sidebar: rustSidebar

---

# add_collection_struct_field()

Adds a struct (array-of-structs) field to an existing collection.

```rust
pub async fn add_collection_struct_field(&self, request: AddCollectionStructFieldRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to alter. Required.

- `struct_field: Option<StructFieldSchema>`

    The [StructFieldSchema](./Collections-StructFieldSchema) describing the new struct field. Adding a struct field to an existing collection requires `nullable(true)`. Required.

    Struct fields also accept type parameters with `type_param()`, such as `mmap.enabled` and `warmup`. Existing keys are preserved when a map is supplied with `type_params()`.

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = AddCollectionStructFieldRequest::builder()
    .collection_name("books")
    .struct_field(
        StructFieldSchema::new()
            .name("events")
            .max_capacity(16)
            .nullable(true)
            .type_param("mmap.enabled", "true")
            .add_field(
                FieldSchema::new()
                    .name("embedding")
                    .data_type(DataType::FloatVector)
                    .dimension(128),
            ),
    )
    .build()?;
client.add_collection_struct_field(request).await?;
```
