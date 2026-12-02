---
title: "alter_collection_field_properties() | Rust"
slug: /rust/rust/Collections-alter_collection_field_properties
sidebar_label: "alter_collection_field_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "修改 Collection 中字段的属性。 | Rust"
type: origin
token: shared-Collections-alter_collection_field_properties
displayed_sidebar: rustSidebar

---

# alter_collection_field_properties()

修改 Collection 中字段的属性。

```rust
pub async fn alter_collection_field_properties(&self, request: AlterCollectionFieldPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property("mmap.enabled", "true")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    拥有该字段的 Collection 名称。必填。

- `field_name: String`

    要更改的字段名称。必填。

- `properties: HashMap<String, String>`

    要在字段上设置或更新的属性。至少需要一个属性。使用 `property()` 添加一个属性。

**返回类型：**

*Result\<()\>*

**返回：**

返回一个表示成功的空结果。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterCollectionFieldPropertiesRequest::builder()
    .collection_name("books")
    .field_name("vector")
    .property("mmap.enabled", "true")
    .build()?;
client.alter_collection_field_properties(request).await?;
```
