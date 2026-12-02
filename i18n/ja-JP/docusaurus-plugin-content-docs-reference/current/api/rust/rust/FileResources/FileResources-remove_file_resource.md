---
title: "remove_file_resource() | Rust"
slug: /rust/rust/FileResources-remove_file_resource
sidebar_label: "remove_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "登録済みのファイルリソースを削除します。 | Rust"
type: origin
token: shared-FileResources-remove_file_resource
displayed_sidebar: rustSidebar

---

# remove_file_resource()

登録済みのファイルリソースを削除します。

```rust
pub async fn remove_file_resource(
    &self,
    request: RemoveFileResourceRequest,
) -> Result<()>
```

## リクエスト構文\{#request-syntax}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
```

**リクエストフィールド：**

- `name: String`

    削除するリソースの名前です。必須です。

**戻り値の型：**

*Result\<()\>*

**戻り値：**

成功した場合は `Ok(())` を返し、失敗した場合は `Error` を返します。

## 例\{#example}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
client.remove_file_resource(request).await?;
```
