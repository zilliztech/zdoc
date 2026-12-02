---
title: "rename_collection() | Rust"
slug: /rust/rust/Collections-rename_collection
sidebar_label: "rename_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションの名前を変更し、必要に応じて別のデータベースに移動します。 | Rust"
type: origin
token: shared-Collections-rename_collection
displayed_sidebar: rustSidebar

---

# rename_collection()

コレクションの名前を変更し、必要に応じて別のデータベースに移動します。

```rust
pub async fn rename_collection(&self, request: RenameCollectionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RenameCollectionRequest::builder()
    .collection_name("books")
    .new_collection_name("library")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースが使用されます。

- `collection_name: String`

    コレクションの現在の名前です。必須です。

- `new_collection_name: String`

    コレクションの新しい名前です。必須です。

- `new_database_name: Option<String>`

    コレクションの移動先データベースです。デフォルトは現在のデータベースです。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = RenameCollectionRequest::builder()
    .collection_name("books")
    .new_collection_name("library")
    .build()?;
client.rename_collection(request).await?;
```
