---
title: "sdk_version() | Rust"
slug: /rust/rust/Management-sdk_version
sidebar_label: "sdk_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回编译时的 Rust SDK 包版本。 | Rust"
type: origin
token: shared-Management-sdk_version
displayed_sidebar: rustSidebar

---

# sdk_version()

返回编译时的 Rust SDK 包版本。

```rust
pub fn sdk_version(&self) -> &'static str
```

**返回类型：**

*&'static str*

**返回：**

在编译时嵌入的 Rust SDK 包版本。

## 示例\{#example}

```rust
println!("sdk version: {}", client.sdk_version());
```
