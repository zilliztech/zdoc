---
title: "create_database() | Rust"
slug: /rust/rust/Database-create_database
sidebar_label: "create_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "接続先の Milvus インスタンスにデータベースを作成します。 | Rust"
type: origin
token: shared-Database-create_database
displayed_sidebar: rustSidebar

---

# create_database()

接続先の Milvus インスタンスにデータベースを作成します。

```rust
pub async fn create_database(&self, request: CreateDatabaseRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    作成するデータベースの名前です。必須です。

- `properties: HashMap<String, String>`

    データベースのプロパティです（例：`database.replica.number`）。省略可能です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = CreateDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.create_database(request).await?;
```
