---
title: "drop_alias() | Rust"
slug: /rust/rust/Collections-drop_alias
sidebar_label: "drop_alias()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "基になるコレクションを削除せずに、エイリアスを削除します。 | Rust"
type: origin
token: shared-Collections-drop_alias
displayed_sidebar: rustSidebar

---

# drop_alias()

基になるコレクションを削除せずに、エイリアスを削除します。

```rust
pub async fn drop_alias(&self, request: DropAliasRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合は、デフォルトのデータベースが使用されます。

- `alias: String`

    削除するエイリアスです。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗時は `Error` を返します。

## 例\{#example}

```rust
let request = DropAliasRequest::builder()
    .alias("featured")
    .build()?;
client.drop_alias(request).await?;
```
