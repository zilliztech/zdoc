---
title: "create_database() | Rust"
slug: /rust/rust/Database-create_database
sidebar_label: "create_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "在已连接的 Milvus 实例中创建 Database。 | Rust"
type: origin
token: shared-Database-create_database
displayed_sidebar: rustSidebar

---

# create_database()

在已连接的 Milvus 实例中创建 Database。

```rust
pub async fn create_database(&self, request: CreateDatabaseRequest) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**请求字段：**

- `database_name: String`

    要创建的 Database 名称。必需。

- `properties: HashMap<String, String>`

    Database 的属性，例如 `database.replica.number`。可选。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.create_database(request).await?;
```
