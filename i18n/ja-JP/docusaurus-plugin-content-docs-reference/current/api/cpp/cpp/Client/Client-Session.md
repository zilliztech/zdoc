---
title: "Session() | C++"
slug: /cpp/cpp/Client-Session
sidebar_label: "Session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "DQL インターフェースのみを公開するクラスタースコープのセッションを作成します。 | C++"
type: docx
token: VTkhdUYKvoYBPRx7EDiczhJhnhe
sidebar_position: 15
keywords: 
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - 最近傍探索
  - LLM 評価
  - zilliz
  - zilliz cloud
  - cloud
  - Session()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# Session()

この操作は、特定のオンデマンドクラスターにバインドされた、DQL インターフェースのみを公開するクラスタースコープのセッションを作成します。

<Admonition type="info" icon="📘" title="Notes">

この操作は Zilliz Cloud にのみ適用されます。

</Admonition>

```cpp
Status Session(const std::string& cluster_id, MilvusClientV2SessionPtr& session)
```

**パラメーター:**

- **cluster_id** (*const std::string&*)

    **[必須]**

    対象クラスターの識別子です。

- **session** (*MilvusClientV2SessionPtr&*)

    返されるクラスタースコープのクライアントビューを保持する変数を設定します。詳細については、[MilvusClientV2Session](./Client-MilvusClientV2Session) を参照してください。

## リクエスト構文\{#request-syntax}

```cpp
milvus::MilvusClientV2SessionPtr session;
auto status = client->Session("cluster-a", session);
```

**戻り値:**

*[Status](./Client-Status)*

成功を確認するには、`status.IsOk()` をチェックしてください。成功した場合、`session` 出力パラメーターには、DQL インターフェースのみを公開するクライアントのクラスタースコープビューが保持され、それを介して実行されるすべての操作は、対象クラスターに自動的にルーティングされます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API の呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細については、[Status](./Client-Status) を参照してください。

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
