---
title: "RenameCollection() | C++"
slug: /cpp/cpp/Collections-RenameCollection
sidebar_label: "RenameCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションの名前を変更します。 | C++"
type: docx
token: WaD1dzpIzohLMKx39p7cGgEEnDh
sidebar_position: 31
keywords: 
  - オープンソースベクトルデータベース
  - ベクトルインデックス
  - オープンソースベクトルデータベース
  - オープンソースベクトルDB
  - zilliz
  - zilliz cloud
  - cloud
  - RenameCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# RenameCollection()

この操作は、コレクションの名前を変更します。

```cpp
Status RenameCollection(const RenameCollectionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = RenameCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name1)
    .WithNewCollectionName(collection_name2)
    .WithTargetDatabaseName(db_name2);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithNewCollectionName(const std::string& collection_name)`

    コレクションの新しい名前を設定します。

- `SetNewCollectionName(const std::string& collection_name)`

    コレクションの新しい名前を設定します。

- `WithTargetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。名前を変更したコレクションは、このデータベースに移動されます。空の場合は、デフォルトのデータベースが適用されます。

- `SetTargetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

**戻り値:**

*[Status](./Client-Status)*

成功したかどうかは `status.IsOk()` で確認できます。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RenameCollection(
    milvus::RenameCollectionRequest()
        .WithCollectionName("old_collection")
        .WithNewCollectionName("new_collection"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
