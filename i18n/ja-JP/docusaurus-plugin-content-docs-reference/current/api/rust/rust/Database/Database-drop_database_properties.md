---
title: "drop_database_properties() | Rust"
slug: /rust/rust/Database-drop_database_properties
sidebar_label: "drop_database_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "要求された変更可能なデータベースプロパティを削除します。 | Rust"
type: origin
token: shared-Database-drop_database_properties
displayed_sidebar: rustSidebar

---

# drop_database_properties()

要求された変更可能なデータベースプロパティを削除します。

```rust
pub async fn drop_database_properties(&self, request: DropDatabasePropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_keys(["test.one", "test.two"])
    .build()?;
```

**リクエストフィールド：**

- `database_name: String`

    更新するデータベースの名前です。必須です。

- `property_keys: HashSet<String>`

    削除するプロパティのキーです。プロパティキーが少なくとも1つ必要です。1つ追加するには、`property_key()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = DropDatabasePropertiesRequest::builder()
    .database_name("my_database")
    .property_key("database.replica.number")
    .build()?;
client.drop_database_properties(request).await?;
```
