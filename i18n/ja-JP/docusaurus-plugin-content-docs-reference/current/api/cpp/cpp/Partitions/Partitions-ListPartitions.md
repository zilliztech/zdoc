---
title: "ListPartitions() | C++"
slug: /cpp/cpp/Partitions-ListPartitions
sidebar_label: "ListPartitions()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、コレクション内のパーティションの一覧を取得します。 | C++"
type: docx
token: PwncdGtEvoxsajxmubhc5O6anqc
sidebar_position: 5
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - ListPartitions()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPartitions()

この操作は、コレクション内のパーティションの一覧を取得します。

```cpp
Status ListPartitions(const ListPartitionsRequest& request, ListPartitionsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListPartitionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**リクエスト メソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    データベース名を設定します。データベース名が空の場合は、デフォルトのデータベースのコレクションを一覧表示します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。パーティションの一覧とその概要情報は、レスポンスオブジェクトに含まれます。

- **response** (*ListPartitionsResponse*)

    - **PartitionInfos** (*const std::ベクトル&lt;PartitionInfo&gt;&*)

        パーティションの情報を取得します。各エントリは、以下のメンバーを持つ `PartitionInfo` です。

        - **Name** (*std::string*)

            このパーティションの名前です。

        - **Id** (*int64_t*)

            このパーティションの内部 ID です。

        - **CreatedUtcTimestamp** (*uint64_t*)

            created_timestamp によって計算された UTC タイムスタンプです。

        - **InMemoryPercentage** (*int64_t*)

            **非推奨。** 常に `0` を返します。ロード状態を取得するには `GetLoadState()` を使用してください。

        - **Loaded** (*bool*)

            **非推奨。** 常に `false` を返します。ロード状態を取得するには `GetLoadState()` を使用してください。

    - **PartitionsNames** (*const std::ベクトル&lt;std::string&gt;&*)

        パーティション名を取得します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返される [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListPartitionsResponse resp_list_part;
status = client->ListPartitions(
    milvus::ListPartitionsRequest().WithDatabaseName(db_name).WithCollectionName(collection_name), resp_list_part);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\nPartitions of " << collection_name << ":" << std::endl;
for (auto& info : resp_list_part.PartitionInfos()) {
    std::cout << "\t" << info.Name() << std::endl;
}
```
