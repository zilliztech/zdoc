---
title: "server_version() | Rust"
slug: /rust/rust/Management-server_version
sidebar_label: "server_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回已连接的 Milvus 服务器版本和可选构建详情。 | Rust"
type: origin
token: shared-Management-server_version
displayed_sidebar: rustSidebar

---

# server_version()

返回已连接的 Milvus 服务器版本和可选构建详情。

```rust
pub async fn server_version(&self, request: GetServerVersionRequest) -> Result<GetServerVersionResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = GetServerVersionRequest::builder()
    .build()?;
```

**请求字段：**

- `detail: bool`

    响应是否包含 git commit、Go 版本和部署模式等构建详情。当值为 `false` 时，仅返回版本字符串。

**返回类型：**

*Result\<GetServerVersionResponse\>*

**返回：**

一个包含服务器版本和可选构建详情的 **GetServerVersionResponse**。如果操作失败，则返回 `Error`。

```rust
GetServerVersionResponse
    version() // -> &str
    build_time() // -> Option<&str>
    git_commit() // -> Option<&str>
    go_version() // -> Option<&str>
    deploy_mode() // -> Option<&str>
```

**方法：**

<NextChannel action="exclude">

- `version()` (*&str*) -

    服务器版本字符串。

- `build_time()` (*Option&lt;&str&gt;*) -

    服务器构建时间（如果已报告）。

- `git_commit()` (*Option&lt;&str&gt;*) -

    服务器构建的 git commit（如果已报告）。

- `go_version()` (*Option&lt;&str&gt;*) -

    用于构建服务器的 Go 版本（如果已报告）。

- `deploy_mode()` (*Option&lt;&str&gt;*) -

    服务器部署模式（如果已报告）。

</NextChannel>

<NextChannel action="include">

- `version()` (*&str*)

    服务器版本字符串。

- `build_time()` (*Option&lt;&str&gt;*)

    服务器构建时间（如果已报告）。

- `git_commit()` (*Option&lt;&str&gt;*)

    服务器构建的 git commit（如果已报告）。

- `go_version()` (*Option&lt;&str&gt;*)

    用于构建服务器的 Go 版本（如果已报告）。

- `deploy_mode()` (*Option&lt;&str&gt;*)

    服务器部署模式（如果已报告）。

</NextChannel>

## 示例\{#example}

```rust
let request = GetServerVersionRequest::builder()
    .detail(true)
    .build()?;
let resp = client.server_version(request).await?;
println!("server: {}", resp.version());
```
