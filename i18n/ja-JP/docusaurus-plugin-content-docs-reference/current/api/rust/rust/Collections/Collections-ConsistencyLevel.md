---
title: "ConsistencyLevel | Rust"
slug: /rust/rust/Collections-ConsistencyLevel
sidebar_label: "ConsistencyLevel"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "この列挙型は、読み取りに適用される一貫性保証を指定します。 | Rust"
type: origin
token: shared-Collections-ConsistencyLevel
displayed_sidebar: rustSidebar

---

# ConsistencyLevel

この列挙型は、読み取りに適用される一貫性保証を指定します。

```rust
pub enum ConsistencyLevel {
    Strong,
    Session,
    Bounded,
    Eventually,
    Customized,
}
```

**定数：**

- **Strong**

    読み取りでは、リクエストの開始前にコミットされたすべてのデータを参照できます。最も強い保証ですが、レイテンシーは最も高くなります。

- **Session**

    セッションごとのタイムスタンプを操作間で共有することで、読み取りでは同じセッションによって以前に書き込まれたデータを参照できます。

- **Bounded**

    読み取りでは、上限のある時間枠内の古さを許容し、最新性を少し犠牲にする代わりにレイテンシーを低減します。

- **Eventually**

    読み取りでは、過去の時点のデータが参照される場合があります。最も弱い保証ですが、レイテンシーは最小になります。

- **Customized**

    非推奨です。呼び出し元がカスタマイズした一貫性保証を選択します。このバリアントは互換性のために引き続き列挙型のデフォルトですが、新しいコードでは、コレクションまたはサーバーのデフォルトが使用されるように、リクエストの一貫性レベルを未設定のままにしてください。

## 例\{#example}

```rust
let request = SearchRequest::builder()
    .collection_name("books")
    .vector_field("embedding")
    .vectors(SearchVectors::Float(vec![vec![0.1, 0.2, 0.3, 0.4]]))
    .limit(5)
    .consistency_level(ConsistencyLevel::Strong)
    .build()?;
```
