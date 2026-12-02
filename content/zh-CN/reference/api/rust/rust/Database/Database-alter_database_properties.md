---
title: "alter_database_properties() | Rust"
slug: /rust/rust/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "更新 Database 的可变属性。 | Rust"
type: origin
token: shared-Database-alter_database_properties
displayed_sidebar: rustSidebar

---

# alter_database_properties()

更新 Database 的可变属性。

```rust
pub async fn alter_database_properties(&self, request: AlterDatabasePropertiesRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
```

**请求字段：**

- `database_name: String`

    要更新的 Database 名称。必需。

- `properties: HashMap<String, String>`

    要在 Database 上设置的可变属性。至少必须设置一个属性。使用 `property()` 添加属性。

**返回类型：**

*Result\<()\>*

**返回值：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
client.alter_database_properties(request).await?;
```
