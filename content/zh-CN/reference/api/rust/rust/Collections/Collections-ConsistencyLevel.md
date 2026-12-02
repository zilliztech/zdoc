---
title: "ConsistencyLevel | Rust"
slug: /rust/rust/Collections-ConsistencyLevel
sidebar_label: "ConsistencyLevel"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "此枚举指定应用于读取操作的一致性保证。 | Rust"
type: origin
token: shared-Collections-ConsistencyLevel
displayed_sidebar: rustSidebar

---

# ConsistencyLevel

此枚举指定应用于读取操作的一致性保证。

```rust
pub enum ConsistencyLevel {
    Strong,
    Session,
    Bounded,
    Eventually,
    Customized,
}
```

**常量：**

- **Strong**

    读取操作可以看到请求开始前已提交的所有数据。这是最强的一致性保证，延迟也最高。

- **Session**

    使用在各操作之间共享的会话级时间戳，使读取操作可以看到同一会话先前写入的数据。

- **Bounded**

    读取操作可以容忍有界时间窗口内的陈旧数据，用少量数据新鲜度换取更低的延迟。

- **Eventually**

    读取操作可能看到过去某一时间点的数据。这是最弱的一致性保证，延迟也最低。

- **Customized**

    已弃用。选择调用方自定义的一致性保证。为保持兼容性，此变体仍为枚举的默认值，但新代码应让请求的一致性级别保持未设置状态，以便使用 Collection 或服务器的默认值。

## 示例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .limit(5)
    .consistency_level(ConsistencyLevel::Strong)
    .build()?;
```
