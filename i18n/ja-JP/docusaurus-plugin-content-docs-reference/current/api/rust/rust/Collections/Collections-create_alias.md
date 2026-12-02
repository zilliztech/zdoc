---
title: "create_alias() | Rust"
slug: /rust/rust/Collections-create_alias
sidebar_label: "create_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "クエリおよび検索リクエストでコレクション名の代わりに使用できるエイリアスを作成します。 | Rust"
type: origin
token: shared-Collections-create_alias
displayed_sidebar: rustSidebar

---

# create_alias()

クエリおよび検索リクエストでコレクション名の代わりに使用できるエイリアスを作成します。

```rust
pub async fn create_alias(&self, request: CreateAliasRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    エイリアスを作成する対象のコレクションの名前です。必須です。

- `alias: String`

    作成するエイリアスです。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = CreateAliasRequest::builder()
    .collection_name("books")
    .alias("featured")
    .build()?;
client.create_alias(request).await?;
```
