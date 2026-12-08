---
title: "HasCollection() | C++"
slug: /cpp/cpp/Collections-HasCollection
sidebar_label: "HasCollection()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、指定したコレクションが存在するかどうかを確認します。 | C++"
type: docx
token: ZLfgdRLpXolwPYx2ZOrcDmxGnnw
sidebar_position: 27
keywords: 
  - LLMs
  - Machine Learning
  - RAG
  - NLP
  - zilliz
  - zilliz cloud
  - cloud
  - HasCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# HasCollection()

指定したコレクションが存在するかどうかを確認します。

```cpp
Status HasCollection(const HasCollectionRequest& request, HasCollectionResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = HasCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    対象のコレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。コレクションが存在するかどうかは、レスポンスオブジェクトに格納されます。

- **response** (*HasCollectionResponse*)

    - **Has** (*bool*)

        コレクションが存在するかどうかを取得します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::HasCollectionResponse response;
status = client->HasCollection(
    milvus::HasCollectionRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Collection exists: " << response.Has() << std::endl;
```
