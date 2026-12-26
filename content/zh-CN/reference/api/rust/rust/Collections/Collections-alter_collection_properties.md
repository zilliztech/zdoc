---
title: "alter_collection_properties() | Rust"
slug: /rust/rust/Collections-alter_collection_properties
sidebar_label: "alter_collection_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "修改 Collection 的属性。 | Rust"
type: origin
token: shared-Collections-alter_collection_properties
displayed_sidebar: rustSidebar

---

# alter_collection_properties()

修改 Collection 的属性。

```rust
pub async fn alter_collection_properties(&self, request: AlterCollectionPropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.ttl.seconds", "60")
    .build()?;
```

**请求字段：**

- `database_name: Option<String>`

    目标 Database 的名称；为空时使用默认 Database。

- `collection_name: String`

    要修改的 Collection 名称。必填。

- `properties: HashMap<String, String>`

    要设置或更新的属性。至少需要一个属性。使用 `property()` 添加一个属性。

**返回类型：**

*Result\<()\>*

**返回：**

返回空结果，表示成功。失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.ttl.seconds", "60")
    .build()?;
client.alter_collection_properties(request).await?;
```

<NextChannel action="include">

无需释放并重新加载，即可将已加载的 Collection 扩容到跨资源组 **rg1** 和 **rg2** 的两个副本：

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.replica.number", "2")
    .property("collection.resource_groups", "rg1,rg2")
    .build()?;
client.alter_collection_properties(request).await?;
```

</NextChannel>
