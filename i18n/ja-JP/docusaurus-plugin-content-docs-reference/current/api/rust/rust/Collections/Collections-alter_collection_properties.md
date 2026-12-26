---
title: "alter_collection_properties() | Rust"
slug: /rust/rust/Collections-alter_collection_properties
sidebar_label: "alter_collection_properties()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コレクションのプロパティを変更します。 | Rust"
type: origin
token: shared-Collections-alter_collection_properties
displayed_sidebar: rustSidebar

---

# alter_collection_properties()

コレクションのプロパティを変更します。

```rust
pub async fn alter_collection_properties(&self, request: AlterCollectionPropertiesRequest) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.ttl.seconds", "60")
    .build()?;
```

**リクエストフィールド：**

- `database_name: Option<String>`

    対象データベースの名前です。空の場合はデフォルトのデータベースを使用します。

- `collection_name: String`

    変更するコレクションの名前です。必須です。

- `properties: HashMap<String, String>`

    設定または更新するプロパティです。少なくとも1つのプロパティが必要です。追加するには `property()` を使用します。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功を示す空の結果を返します。失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.ttl.seconds", "60")
    .build()?;
client.alter_collection_properties(request).await?;
```

<NextChannel action="include">

ロード済みのコレクションを、リリースして再ロードすることなく、リソースグループ **rg1** と **rg2** にまたがる 2 つのレプリカにスケールします：

```rust
let request = AlterCollectionPropertiesRequest::builder()
    .collection_name("books")
    .property("collection.replica.number", "2")
    .property("collection.resource_groups", "rg1,rg2")
    .build()?;
client.alter_collection_properties(request).await?;
```

</NextChannel>
