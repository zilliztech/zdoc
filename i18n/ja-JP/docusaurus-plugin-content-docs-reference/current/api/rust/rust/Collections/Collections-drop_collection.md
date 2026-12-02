---
title: "drop_collection() | Rust"
slug: /rust/rust/Collections-drop_collection
sidebar_label: "drop_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションを、そのパーティション、インデックス、保存済みセグメントとともに削除します。 | Rust"
type: origin
token: shared-Collections-drop_collection
displayed_sidebar: rustSidebar

---

# drop_collection()

コレクションを、そのパーティション、インデックス、保存済みセグメントとともに削除します。

```rust
pub async fn drop_collection(&self, request: DropCollectionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象のデータベース名です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    削除するコレクションの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。この操作は破壊的であり、元に戻すことはできません。失敗時には `Error` を返します。

## 例\{#example}

```rust
let request = DropCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.drop_collection(request).await?;
```
