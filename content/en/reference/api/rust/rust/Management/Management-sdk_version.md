---
title: "sdk_version() | Rust"
slug: /rust/rust/Management-sdk_version
sidebar_label: "sdk_version()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Returns the compile-time Rust SDK package version. | Rust"
type: origin
token: shared-Management-sdk_version
displayed_sidebar: rustSidebar

---

# sdk_version()

Returns the compile-time Rust SDK package version.

```rust
pub fn sdk_version(&self) -> &'static str
```

**RETURN TYPE:**

*&'static str*

**RETURNS:**

The Rust SDK package version embedded at compile time.

## Example\{#example}

```rust
println!("sdk version: {}", client.sdk_version());
```
