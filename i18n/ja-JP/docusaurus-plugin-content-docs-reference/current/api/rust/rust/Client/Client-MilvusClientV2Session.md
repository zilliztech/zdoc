---
title: "MilvusClientV2Session | Rust"
slug: /rust/rust/Client-MilvusClientV2Session
sidebar_label: "MilvusClientV2Session"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "DQL インターフェースのみを公開する ClientV2 のクラスタースコープビューです。 | Rust"
type: origin
token: shared-Client-MilvusClientV2Session
displayed_sidebar: rustSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2Session

DQL インターフェースのみを公開する [ClientV2](./Client-MilvusClientV2) のクラスタースコープビューです。

<Admonition type="info" icon="📘" title="Notes">

この型は Zilliz Cloud にのみ適用されます。

</Admonition>

[`ClientV2::session`](./Client-MilvusClientV2) を通じて作成されたセッションは、親クライアントのチャネル、選択されたデータベース、RPC 設定、およびキャッシュを共有し、すべての DQL リクエストを対象のグローバルクラスター識別子にルーティングします。スキーマ、DML、管理操作は公開しません。セッションを閉じると、セッションはクローズ済みとしてマークされ、使用するセッションのクローンに関係なく、以降のすべての呼び出しが失敗します。

```rust
pub fn session(&self, cluster_id: impl Into<String>) -> Result<MilvusClientV2Session>
```

`ClientV2::session` は、`cluster_id` が空の場合に `Error` を返します。

**パラメーター：**

| パラメーター | 型 | 説明 |
| --- | --- | --- |
| `cluster_id` | `String` | すべてのリクエストのルーティング先となる、対象のグローバルクラスター識別子です。グローバルクラスター接続は、リクエストを処理するメンバークラスターを選択します。通常のサーバーは、クラスタールーティングをサポートしていない場合、このパラメーターを無視します。 |

**メソッド：**

- `pub fn cluster_id(&self) -> &str`

    対象のクラスター識別子を返します。

- `pub async fn search(&self, request: SearchRequest) -> Result<SearchResponse>`

    対象のクラスター内のベクトルフィールドを検索します。

- `pub async fn hybrid_search(&self, request: HybridSearchRequest) -> Result<SearchResponse>`

    対象のクラスターで、再ランキング戦略と組み合わせて複数のベクトル検索を実行します。

- `pub async fn query(&self, request: QueryRequest) -> Result<QueryResponse>`

    対象のクラスター内のエンティティをクエリします。

- `pub async fn get(&self, request: GetRequest) -> Result<GetResponse>`

    対象のクラスター内のエンティティを主キー値で取得します。

- `pub async fn query_iterator(&self, request: QueryIteratorRequest) -> Result<QueryIterator>`

    対象のクラスターにバインドされたクエリイテレーターを作成します。セッションを閉じると、このイテレーターの後続のページも停止します。

- `pub async fn search_iterator(&self, request: SearchIteratorRequest) -> Result<SearchIterator>`

    対象のクラスターにバインドされた検索イテレーターを作成します。セッションを閉じると、このイテレーターの後続のページも停止します。

- `pub fn close(&self)`

    親クライアントとの接続を切断せずに、このセッションビューを閉じます。このセッションに対する以降のすべての呼び出しは、閉じる前に作成されたクローンに対するものを含め、エラーで失敗します。

## 例\{#example}

```rust
use milvus::v2::prelude::*;

let config = ConnectConfig::new()
    .uri("YOUR_CLUSTER_ENDPOINT")
    .token("YOUR_CLUSTER_TOKEN");
let client = ClientV2::new(&config).await?;

let session = client.session("my-cluster-id")?;
```
