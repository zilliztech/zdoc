---
title: "release_collection() | Rust"
slug: /rust/rust/Collections-release_collection
sidebar_label: "release_collection()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのロード済みデータをクエリノードから解放し、その定義は保持します。 | Rust"
type: origin
token: shared-Collections-release_collection
displayed_sidebar: rustSidebar

---

# release_collection()

コレクションのロード済みデータをクエリノードから解放し、その定義は保持します。

```rust
pub async fn release_collection(&self, request: ReleaseCollectionRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースを使用します。

- `collection_name: String`

    解放するコレクションの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = ReleaseCollectionRequest::builder()
    .collection_name("books")
    .build()?;
client.release_collection(request).await?;
```
