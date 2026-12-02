---
title: "truncate_collection() | Rust"
slug: /rust/rust/Collections-truncate_collection
sidebar_label: "truncate_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションからすべてのエンティティを削除します。 | Rust"
type: origin
token: shared-Collections-truncate_collection
displayed_sidebar: rustSidebar

---

# truncate_collection()

コレクションからすべてのエンティティを削除します。

```rust
pub async fn truncate_collection(&self, request: TruncateCollectionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    切り詰めるコレクションの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時には `Error` を返します。

## 例\{#example}

```rust
let request = TruncateCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.truncate_collection(request).await?;
```
