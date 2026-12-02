---
title: "alter_alias() | Rust"
slug: /rust/rust/Collections-alter_alias
sidebar_label: "alter_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "エイリアスを現在のコレクションから別のコレクションに付け替えます。 | Rust"
type: origin
token: shared-Collections-alter_alias
displayed_sidebar: rustSidebar

---

# alter_alias()

エイリアスを現在のコレクションから別のコレクションに付け替えます。

```rust
pub async fn alter_alias(&self, request: AlterAliasRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    エイリアスの新しい参照先とするコレクションの名前です。必須です。

- `alias: String`

    参照先を変更するエイリアスです。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = AlterAliasRequest::builder()
    .collection_name("archive")
    .alias("featured")
    .build()?;
client.alter_alias(request).await?;
```
