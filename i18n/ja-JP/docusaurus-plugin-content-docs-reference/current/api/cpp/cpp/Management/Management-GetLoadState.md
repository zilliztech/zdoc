---
title: "GetLoadState() | C++"
slug: /cpp/cpp/Management-GetLoadState
sidebar_label: "GetLoadState()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクションまたはパーティションのロード状態を取得します。 | C++"
type: docx
token: Vs0rdbqzcoC2ODxjnR3cN1imnPd
sidebar_position: 12
keywords: 
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - Annoy ベクトル search
  - milvus
  - zilliz
  - zilliz cloud
  - cloud
  - GetLoadState()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetLoadState()

この操作は、コレクションまたはパーティションのロード状態を取得します。

```cpp
Status GetLoadState(const GetLoadStateRequest& request, GetLoadStateResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GetLoadStateRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionNames(partition_names);
```

**リクエスト メソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionNames(std::set<std::string>&& partition_names)`

    パーティション名を設定します。このパラメーターは任意です。指定した場合は、該当パーティションのロード状態を返します。空の場合は、指定されたコレクションのロード状態を返します。

- `SetPartitionNames(std::set<std::string>&& partition_names)`

    パーティションのロード状態を取得するためのパーティション名を設定します。パーティション名のリストが空の場合は、コレクションのロード状態を取得します。

- `AddPartitionName(const std::string& partition_name)`

    ロード状態を取得するパーティション名を追加します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。ロード状態とロードの進行状況はレスポンスオブジェクトに含まれます。

- **response** (*GetLoadStateResponse*)

    - **Progress** (*int64_t*)

        ロードの進行状況をパーセント値で取得します。

    - **State** (*LoadState*)

        ロード状態を取得します。


LoadState のメンバー:

**定数:**

- **LOAD_STATE_NOT_EXIST** (0)

    コレクションまたはパーティションが存在しません。

- **LOAD_STATE_NOT_LOAD** (1)

    コレクションまたはパーティションは存在しますが、クエリノードのメモリにロードされていません。検索する前に `LoadCollection()` または `LoadPartitions()` を呼び出してください。

- **LOAD_STATE_LOADING** (2)

    コレクションまたはパーティションは現在クエリノードのメモリにロード中です。状態が `LOAD_STATE_LOADED` に遷移するまでお待ちください。

- **LOAD_STATE_LOADED** (3)

    完全にロードされ、`Search()` および `Query()` 操作を実行できる状態です。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::GetLoadStateResponse load_response;
status = client->GetLoadState(
    milvus::GetLoadStateRequest()
        .WithDatabaseName(db_name)
        .WithCollectionName(collection_name),
    load_response
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\tCollection load state: " << std::to_string(load_response.State()) << std::endl;
```
