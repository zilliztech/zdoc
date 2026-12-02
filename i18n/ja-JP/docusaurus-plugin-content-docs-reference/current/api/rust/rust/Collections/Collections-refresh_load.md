---
title: "refresh_load() | Rust"
slug: /rust/rust/Collections-refresh_load
sidebar_label: "refresh_load()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ロード済みのコレクションまたはそのパーティションをクエリノード上でリフレッシュします。 | Rust"
type: origin
token: shared-Collections-refresh_load
displayed_sidebar: rustSidebar

---

# refresh_load()

ロード済みのコレクションまたはそのパーティションをクエリノード上でリフレッシュします。

```rust
pub async fn refresh_load(&self, request: RefreshLoadRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RefreshLoadRequest::builder()
    .collection_name("books")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `collection_name: String`

    リフレッシュするコレクションの名前です。必須です。

- `sync: bool`

    更新後のロードが完了するまでポーリングするかどうかです。デフォルトは `true` です。

- `timeout_ms: i64`

    リフレッシュ全体の待機タイムアウトです（ミリ秒単位）。0 以下の値は無期限に待機します。デフォルトは `60000` です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。新しいデータまたはインデックスの変更後に、既存のロード済みビューを更新する必要がある場合に使用します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = RefreshLoadRequest::builder()
    .collection_name("books")
    .build()?;
client.refresh_load(request).await?;
```
