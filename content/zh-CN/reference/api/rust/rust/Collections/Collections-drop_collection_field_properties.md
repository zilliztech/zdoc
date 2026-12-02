---
title: "drop_collection_field_properties() | Rust"
slug: /rust/rust/Collections-drop_collection_field_properties
sidebar_label: "drop_collection_field_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "移除 Collection 中字段的属性。 | Rust"
type: origin
token: shared-Collections-drop_collection_field_properties
displayed_sidebar: rustSidebar

---

# drop_collection_field_properties()

移除 Collection 中字段的属性。

```rust
pub async fn drop_collection_field_properties(&self, request: DropCollectionFieldPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = DropCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property_key("mmap.enabled")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该字段的 Collection 名称。必填。

- `field_name: String`

    要更改的字段名称。必填。

- `property_keys: HashSet<String>`

    要从字段中移除的属性键。至少需要一个键。使用 `property_key()` 添加一个键。

**返回类型：**

*Result\<()\>*

**返回：**

返回表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = DropCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property_key("mmap.enabled")
    .build()?;
client.drop_collection_field_properties(request).await?;
```
