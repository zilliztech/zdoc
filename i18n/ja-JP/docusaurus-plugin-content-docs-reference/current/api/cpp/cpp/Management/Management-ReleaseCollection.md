---
title: "ReleaseCollection() | C++"
slug: /cpp/cpp/Management-ReleaseCollection
sidebar_label: "ReleaseCollection()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、クエリノードからコレクションデータを解放します。 | C++"
type: docx
token: RzmYdsC1joL3LuxT765csIbwnCh
sidebar_position: 22
keywords: 
  - ベクトル類似検索
  - 近似最近傍検索
  - DiskANN
  - スパースベクトル
  - zilliz
  - zilliz cloud
  - クラウド
  - ReleaseCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# ReleaseCollection()

この操作は、クエリノードからコレクションデータを解放します。

```cpp
Status ReleaseCollection(const ReleaseCollectionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ReleaseCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

**戻り値：**

*[Status](./Client-Status)*

成功したことを確認するには、`status.IsOk()` を確認します。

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

status = client->ReleaseCollection(
    milvus::ReleaseCollectionRequest()
        .WithCollectionName(collection_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
