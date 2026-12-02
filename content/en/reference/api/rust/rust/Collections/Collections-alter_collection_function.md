---
title: "alter_collection_function() | Rust"
slug: /rust/rust/Collections-alter_collection_function
sidebar_label: "alter_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Alters a function attached to a collection schema. | Rust"
type: origin
token: shared-Collections-alter_collection_function
displayed_sidebar: rustSidebar

---

# alter_collection_function()

Alters a function attached to a collection schema.

```rust
pub async fn alter_collection_function(&self, request: AlterCollectionFunctionRequest) -> Result<()>
```

## Request Syntax\{#request-syntax}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection that owns the function. Required.

- `function: Option<Function>`

    The updated function definition. Required. See [Function](./Function-Function).

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = AlterCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25)
            .add_output_field("title_vector"),
    )
    .build()?;
client.alter_collection_function(request).await?;
```
