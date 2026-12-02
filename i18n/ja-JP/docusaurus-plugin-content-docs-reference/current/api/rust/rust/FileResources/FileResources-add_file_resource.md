---
title: "add_file_resource() | Rust"
slug: /rust/rust/FileResources-add_file_resource
sidebar_label: "add_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "外部テーブルワークフロー用の名前付きファイルリソースを登録します。 | Rust"
type: origin
token: shared-FileResources-add_file_resource
displayed_sidebar: rustSidebar

---

# add_file_resource()

外部テーブルワークフロー用の名前付きファイルリソースを登録します。

```rust
pub async fn add_file_resource(
    &self,
    request: AddFileResourceRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
```

**リクエストフィールド：**

- `name: String`

    リソース名です。必須です。

- `path: String`

    リソースのファイルパスです。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
client.add_file_resource(request).await?;
```
