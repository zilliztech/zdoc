---
title: "sdk_version() | Rust"
slug: /rust/rust/Management-sdk_version
sidebar_label: "sdk_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "コンパイル時の Rust SDK パッケージバージョンを返します。 | Rust"
type: origin
token: shared-Management-sdk_version
displayed_sidebar: rustSidebar

---

# sdk_version()

コンパイル時の Rust SDK パッケージバージョンを返します。

```rust
pub fn sdk_version(&self) -> &'static str
```

**戻り値の型：**

*&'static str*

**戻り値：**

コンパイル時に埋め込まれた Rust SDK パッケージのバージョンです。

## 例\{#example}

```rust
println!("sdk version: {}", client.sdk_version());
```
