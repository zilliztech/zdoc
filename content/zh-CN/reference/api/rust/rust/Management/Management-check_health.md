---
title: "check_health() | Rust"
slug: /rust/rust/Management-check_health
sidebar_label: "check_health()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "检查已连接的 Milvus 服务器是否健康。| Rust"
type: origin
token: shared-Management-check_health
displayed_sidebar: rustSidebar

---

# check_health()

检查已连接的 Milvus 服务器是否健康。

```rust
pub async fn check_health(&self, request: CheckHealthRequest) -> Result<CheckHealthResponse>
```

## 请求语法\{#request-syntax}

```rust
let request = CheckHealthRequest::builder()
    .build()?;
```

**请求字段：**

此请求不接受任何字段。

**返回类型：**

*Result\<CheckHealthResponse\>*

**返回：**

返回一个包含服务器健康状态和配额状态的 **CheckHealthResponse**。如果操作失败，则返回 `Error`。

```rust
CheckHealthResponse
    is_healthy() // -> bool
    reasons() // -> &[String]
    quota_states() // -> &[String]
```

**方法：**

<NextChannel action="exclude">

- `is_healthy()` （*bool*） -

    服务器是否健康。

- `reasons()` （*&[String]*） -

    健康检查原因，包括任何失败。

- `quota_states()` （*&[String]*） -

    服务器报告的当前配额状态。

</NextChannel>

<NextChannel action="include">

- `is_healthy()` (*bool*)

    服务器是否健康。

- `reasons()` (*&[String]*)

    健康检查原因，包括任何失败。

- `quota_states()` (*&[String]*)

    服务器报告的当前配额状态。

</NextChannel>

## 示例\{#example}

```rust
let request = CheckHealthRequest::builder().build()?;
let resp = client.check_health(request).await?;
assert!(resp.is_healthy());
```
