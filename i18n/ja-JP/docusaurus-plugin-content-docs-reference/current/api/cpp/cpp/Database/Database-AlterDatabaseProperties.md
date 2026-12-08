---
title: "AlterDatabaseProperties() | C++"
slug: /cpp/cpp/Database-AlterDatabaseProperties
sidebar_label: "AlterDatabaseProperties()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、データベースのプロパティを変更します。 | C++"
type: docx
token: XPsfdhNDhopm2Ux7HKncEtZonjh
sidebar_position: 1
keywords: 
  - milvus benchmark
  - managed milvus
  - Serverless ベクトル データベース
  - milvus open source
  - zilliz
  - zilliz cloud
  - cloud
  - AlterDatabaseProperties()
  - cppv30
displayed_sidebar: cppSidebar

---

# AlterDatabaseProperties()

この操作は、データベースのプロパティを変更します。

```cpp
Status AlterDatabaseProperties(const AlterDatabasePropertiesRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AlterDatabasePropertiesRequest()
    .WithDatabaseName(db_name)
    .WithProperties(properties);
```

**リクエスト メソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    このデータベースの変更後のプロパティを設定します。利用可能なデータベースのプロパティについては、[このページ](https://milvus.io/docs/manage_databases.md#Manage-database-properties)を参照してください。

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    このデータベースの変更後のプロパティを設定します。

- `AddProperty(const std::string& key, const std::string& property)`

    このデータベースにプロパティを追加します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判断します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->AlterDatabaseProperties(
    milvus::AlterDatabasePropertiesRequest()
        .WithDatabaseName("my_database")
        .AddProperty("key", "value"));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
