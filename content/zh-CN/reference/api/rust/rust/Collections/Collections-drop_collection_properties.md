---
title: "drop_collection_properties() | Rust"
slug: /rust/rust/Collections-drop_collection_properties
sidebar_label: "drop_collection_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "从 Collection 中移除属性。 | Rust"
type: origin
token: shared-Collections-drop_collection_properties
displayed_sidebar: rustSidebar

---

# drop_collection_properties()

从 Collection 中移除属性。

```rust
pub async fn drop_collection_properties(&self, request: DropCollectionPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要修改的 Collection 的名称。必需。

- `property_keys: HashSet<String>`

    要移除的属性的键。至少需要一个键。使用 `property_key()` 添加一个键。

**返回类型：**

*Result\<()\>*

**返回：**

返回空结果表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property_key("collection.ttl.seconds")
    .build()?;
client.drop_collection_properties(request).await?;
```
