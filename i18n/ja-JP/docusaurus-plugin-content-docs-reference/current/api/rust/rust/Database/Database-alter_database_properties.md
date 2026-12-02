---
title: "alter_database_properties() | Rust"
slug: /rust/rust/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "データベースの変更可能なプロパティを更新します。 | Rust"
type: origin
token: shared-Database-alter_database_properties
displayed_sidebar: rustSidebar

---

# alter_database_properties()

データベースの変更可能なプロパティを更新します。

```rust
pub async fn alter_database_properties(&self, request: AlterDatabasePropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
```

**リクエストフィールド:**

- `database_name: String`

    更新するデータベースの名前です。必須です。

- `properties: HashMap<String, String>`

    データベースに設定する変更可能なプロパティです。少なくとも 1 つのプロパティが必要です。追加するには `property()` を使用します。

**戻り値の型:**

*Result\<()\>*

**戻り値:**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AlterDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property("database.replica.number", "2")
    .build()?;
client.alter_database_properties(request).await?;
```
