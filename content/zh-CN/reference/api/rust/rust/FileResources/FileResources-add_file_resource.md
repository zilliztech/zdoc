---
title: "add_file_resource() | Rust"
slug: /rust/rust/FileResources-add_file_resource
sidebar_label: "add_file_resource()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "为外部表工作流注册具名文件资源。 | Rust"
type: origin
token: shared-FileResources-add_file_resource
displayed_sidebar: rustSidebar

---

# add_file_resource()

为外部表工作流注册具名文件资源。

```rust
pub async fn add_file_resource(
    &self,
    request: AddFileResourceRequest,
) -> Result<()>
```

## 请求语法\{#request-syntax}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
```

**请求字段：**

- `name: String`

    资源名称。必需。

- `path: String`

    资源的文件路径。必需。

**返回类型：**

*Result\<()\>*

**返回：**

成功时返回 `Ok(())`，失败时返回 `Error`。

## 示例\{#example}

```rust
let request = AddFileResourceRequest::builder()
    .name("embedding_model")
    .path("/models/embedding.bin")
    .build()?;
client.add_file_resource(request).await?;
```
