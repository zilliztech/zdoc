---
title: "drop_database() | Rust"
slug: /rust/rust/Database-drop_database
sidebar_label: "drop_database()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "サーバーポリシーに従って、データベースとそのデータベースが所有するリソースを削除します。 | Rust"
type: origin
token: shared-Database-drop_database
displayed_sidebar: rustSidebar

---

# drop_database()

サーバーポリシーに従って、データベースとそのデータベースが所有するリソースを削除します。

```rust
pub async fn drop_database(&self, request: DropDatabaseRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    削除するデータベースの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功時は `Ok(())` を返し、失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropDatabaseRequest::builder()
    .database_name("my_database")
    .build()?;
client.drop_database(request).await?;
```
