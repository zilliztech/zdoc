---
title: "alter_index_properties() | Rust"
slug: /rust/rust/Management-alter_index_properties
sidebar_label: "alter_index_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "既存のインデックスのプロパティを変更します。 | Rust"
type: origin
token: shared-Management-alter_index_properties
displayed_sidebar: rustSidebar

---

# alter_index_properties()

既存のインデックスのプロパティを変更します。

```rust
pub async fn alter_index_properties(&self, request: AlterIndexPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    インデックスを所有するコレクションの名前です。必須です。

- `index_name: String`

    変更するインデックスの名前です。必須です。

- `properties: HashMap<String, String>`

    `mmap.enabled` など、インデックスに設定するプロパティです。追加するには `property()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AlterIndexPropertiesRequest::builder()
    .collection_name("books")
    .index_name("embedding_idx")
    .properties(HashMap::from([("mmap.enabled".to_string(), "true".to_string())]))
    .build()?;
client.alter_index_properties(request).await?;
```
