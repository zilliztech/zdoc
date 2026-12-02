---
title: "remove_file_resource() | Rust"
slug: /rust/rust/FileResources-remove_file_resource
sidebar_label: "remove_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "移除已注册的文件资源。 | Rust"
type: origin
token: shared-FileResources-remove_file_resource
displayed_sidebar: rustSidebar

---

# remove_file_resource()

移除已注册的文件资源。

```rust
pub async fn remove_file_resource(
    &self,
    request: RemoveFileResourceRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
```

**请求字段：**

- `name: String`

    要移除的资源名称。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`；失败时返回 `Error`。

## 示例\{#example}

```rust
let request = RemoveFileResourceRequest::builder()
    .name("embedding_model")
    .build()?;
client.remove_file_resource(request).await?;
```
