---
title: "drop_index_properties() | Rust"
slug: /rust/rust/Management-drop_index_properties
sidebar_label: "drop_index_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从现有索引中删除属性。 | Rust"
type: origin
token: shared-Management-drop_index_properties
displayed_sidebar: rustSidebar

---

# drop_index_properties()

从现有索引中删除属性。

```rust
pub async fn drop_index_properties(&self, request: DropIndexPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .property_keys(HashSet::from(["mmap.enabled".to_string()]))
    .build()?;
```

**参数：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该索引的 Collection 的名称。必需。

- `index_name: String`

    要删除其属性的索引的名称。必需。

- `property_keys: HashSet<String>`

    要从索引中删除的属性的键。使用 `property_key()` 添加一个键。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .property_keys(HashSet::from(["mmap.enabled".to_string()]))
    .build()?;
client.drop_index_properties(request).await?;
```
