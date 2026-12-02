---
title: "alter_index_properties() | Rust"
slug: /rust/rust/Management-alter_index_properties
sidebar_label: "alter_index_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "修改现有索引的属性。 | Rust"
type: origin
token: shared-Management-alter_index_properties
displayed_sidebar: rustSidebar

---

# alter_index_properties()

修改现有索引的属性。

```rust
pub async fn alter_index_properties(&self, request: AlterIndexPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
```

**参数：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    该索引所属 Collection 的名称。必需。

- `index_name: String`

    要修改的索引的名称。必需。

- `properties: HashMap<String, String>`

    要在索引上设置的属性，例如 `mmap.enabled`。使用 `property()` 添加属性。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
client.alter_index_properties(request).await?;
```
