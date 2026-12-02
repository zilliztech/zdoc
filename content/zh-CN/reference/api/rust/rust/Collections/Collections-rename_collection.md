---
title: "rename_collection() | Rust"
slug: /rust/rust/Collections-rename_collection
sidebar_label: "rename_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "重命名 Collection，并可选择将其移至另一个 Database。| Rust"
type: origin
token: shared-Collections-rename_collection
displayed_sidebar: rustSidebar

---

# rename_collection()

重命名 Collection，并可选择将其移至另一个 Database。

```rust
pub async fn rename_collection(&self, request: RenameCollectionRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = RenameCollectionRequest::builder()
    .collection_name("books")
    .new_collection_name("library")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    Collection 的当前名称。必需。

- `new_collection_name: String`

    Collection 的新名称。必需。

- `new_database_name: Option<String>`

    用于将 Collection 移至的 Database；默认为当前 Database。

**返回类型：**

*Result\<()\>*

**返回：**

返回空结果以表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = RenameCollectionRequest::builder()
    .collection_name("books")
    .new_collection_name("library")
    .build()?;
client.rename_collection(request).await?;
```
