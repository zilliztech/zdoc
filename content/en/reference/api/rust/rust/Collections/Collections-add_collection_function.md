---
title: "add_collection_function() | Rust"
slug: /rust/rust/Collections-add_collection_function
sidebar_label: "add_collection_function()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Adds a function to an existing collection. | Rust"
type: origin
token: shared-Collections-add_collection_function
displayed_sidebar: rustSidebar

---

# add_collection_function()

Adds a function to an existing collection.

```rust
pub async fn add_collection_function(&self, request: AddCollectionFunctionRequest) -> Result<()>
```

This request type is **deprecated**: Milvus 3.0 and later do not support adding a function separately. Use `AddFunctionFieldRequest` instead.

## Request Syntax\{#request-syntax}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
```

**REQUEST FIELDS:**

- `database_name: Option<String>`

    Name of the target database; uses the default database when empty.

- `collection_name: String`

    Name of the collection to alter. Required.

- `function: Option<Function>`

    The function to add, including its name and type. Required. See [Function](./Function-Function).

**RETURN TYPE:**

*Result\<()\>*

**RETURNS:**

Returns an empty result indicating success. Returns `Error` on failure.

## Example\{#example}

```rust
let request = AddCollectionFunctionRequest::builder()
    .collection_name("books")
    .function(
        Function::new()
            .name("bm25_title")
            .function_type(FunctionType::Bm25),
    )
    .build()?;
client.add_collection_function(request).await?;
```
