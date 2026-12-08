---
title: "DropPartition() | C++"
slug: /cpp/cpp/Partitions-DropPartition
sidebar_label: "DropPartition()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、インデックスおよびセグメントを含めてパーティションを削除します。 | C++"
type: docx
token: SBLUdI6Wworo1oxrfAOcnH7jnFd
sidebar_position: 2
keywords: 
  - AI Agent
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - DropPartition()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropPartition()

この操作は、インデックスおよびセグメントを含めてパーティションを削除します。

```cpp
Status DropPartition(const DropPartitionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DropPartitionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionName(const std::string& partition_name)`

    パーティション名を設定します。

- `SetPartitionName(const std::string& partition_name)`

    パーティション名を設定します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判断します。

**エラー処理:**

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

status = client->DropPartition(
    milvus::DropPartitionRequest()
        .WithCollectionName(collection_name)
        .WithPartitionName(partition_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
