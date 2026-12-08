---
title: "ListIndexes() | C++"
slug: /cpp/cpp/Management-ListIndexes
sidebar_label: "ListIndexes()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションのインデックス名を取得します。 | C++"
type: docx
token: QO98dfF7qoLAWYxwsy2cfalvntc
sidebar_position: 15
keywords: 
  - Faiss ベクトルデータベース
  - Chroma ベクトルデータベース
  - nlp 検索
  - LLM のハルシネーション
  - zilliz
  - zilliz cloud
  - cloud
  - ListIndexes()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListIndexes()

この操作は、コレクションのインデックス名を取得します。

```cpp
Status ListIndexes(const ListIndexesRequest& request, ListIndexesResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListIndexesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `WithFieldName(const std::string& field_name)`

    フィールド名を設定します。空の場合は、すべてのフィールドのインデックスが返されます。

- `SetFieldName(const std::string& field_name)`

    フィールド名を設定します。空の場合は、すべてのフィールドのインデックスが返されます。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。インデックス名はレスポンスオブジェクトに格納されます。

- **response** (*ListIndexesResponse*)

    - **IndexNames** (*const std::ベクトル&lt;std::string&gt;&*)

        インデックス名を取得します。

    - **Descs** (*const std::ベクトル&lt;IndexDesc&gt;&*)

        インデックスの説明を取得します。
        [IndexDesc](./Management-IndexDesc) を参照してください。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListIndexesResponse response;
status = client->ListIndexes(
    milvus::ListIndexesRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& index_name : response.IndexNames()) {
    std::cout << "Index: " << index_name << std::endl;
}
```
