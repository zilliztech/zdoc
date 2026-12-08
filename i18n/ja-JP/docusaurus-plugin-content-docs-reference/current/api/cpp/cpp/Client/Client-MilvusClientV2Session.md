---
title: "MilvusClientV2Session | C++"
slug: /cpp/cpp/Client-MilvusClientV2Session
sidebar_label: "MilvusClientV2Session"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "特定のオンデマンドクラスターにバインドされ、DQL インターフェースのみを公開する MilvusClientV2 のクラスタースコープビューです。 | C++"
type: origin
token: shared-Client-MilvusClientV2Session
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# MilvusClientV2Session

特定のオンデマンドクラスターにバインドされ、DQL インターフェースのみを公開する MilvusClientV2 のクラスタースコープビューです。

<Admonition type="info" icon="📘" title="Notes">

この型は Zilliz Cloud にのみ適用されます。

</Admonition>

```cpp
using MilvusClientV2SessionPtr = std::shared_ptr<MilvusClientV2Session>;
```

**メソッド:**

- `ClusterID()`

    対象クラスターの識別子を取得します。

- `Search(const SearchRequest& request, SearchResponse& response)`

    対象クラスターでベクトル類似度検索を実行します。

- `SearchIterator(const SearchIteratorRequest& request, SearchIteratorPtr& iterator)`

    対象クラスターから結果をバッチ単位で取得する検索イテレーターを作成します。

- `HybridSearch(const HybridSearchRequest& request, HybridSearchResponse& response)`

    対象クラスターでハイブリッド（マルチベクトル、再ランキング）検索を実行します。

- `Query(const QueryRequest& request, QueryResponse& response)`

    式フィルターを使用して、対象クラスターのエンティティをクエリします。

- `Get(const GetRequest& request, GetResponse& response)`

    対象クラスターのエンティティを主キーでクエリします。

- `QueryIterator(const QueryIteratorRequest& request, QueryIteratorPtr& iterator)`

    対象クラスターからクエリ結果をバッチ単位で取得するクエリイテレーターを作成します。

- `Close()`

    親クライアントとの接続を切断せずに、このセッションビューを閉じます。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    return;
}

milvus::MilvusClientV2SessionPtr session;
status = client->Session("cluster-a", session);
if (!status.IsOk()) {
    return;
}

milvus::SearchRequest request;
request.WithCollectionName("demo").WithLimit(3);
request.AddFloatVector(std::vector<float>{0.1f, 0.2f, 0.3f, 0.4f});
milvus::SearchResponse response;
session->Search(request, response);
```
