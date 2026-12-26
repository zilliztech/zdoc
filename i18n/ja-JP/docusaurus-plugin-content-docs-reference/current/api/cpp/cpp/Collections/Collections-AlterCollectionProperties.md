---
title: "AlterCollectionProperties() | C++"
slug: /cpp/cpp/Collections-AlterCollectionProperties
sidebar_label: "AlterCollectionProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のコレクションのプロパティを変更します。 | C++"
type: docx
token: P8QFdIyQiojuy1xDQwecMgwRnHg
sidebar_position: 7
keywords: 
  - 音声類似性検索
  - Elastic ベクトルデータベース
  - Pinecone vs Milvus
  - Chroma vs Milvus
  - zilliz
  - zilliz cloud
  - cloud
  - AlterCollectionProperties()
  - cppv30
displayed_sidebar: cppSidebar

---

# AlterCollectionProperties()

この操作は、既存のコレクションのプロパティを変更します。

```cpp
Status AlterCollectionProperties(const AlterCollectionPropertiesRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithProperties(properties)
    .AddProperty(key, property);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象データベースの名前を設定します。空のままにすると、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象データベース名を設定します。空の場合はデフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    変更するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithProperties(std::unordered_map<std::string, std::string>&& properties)`

    コレクションに適用するプロパティを key/value のペアとして設定します。リクエストは右辺値参照を介してマップの所有権を取得するため、std::move で渡します。

- `SetProperties(std::unordered_map<std::string, std::string>&& properties)`

    このコレクションの変更後のプロパティを設定します。

- `AddProperty(const std::string& key, const std::string& property)`

    コレクションに適用する単一のプロパティの key/value のペアを追加します。

**戻り値：**

*[Status](./Client-Status)*

コレクションのプロパティが正常に変更されたかどうかを示す [Status](./Client-Status) を返します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で AlterCollectionProperties() を呼び出し、コレクションのプロパティを変更します。

<NextChannel action="exclude">

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .AddProperty("mmap.enabled", "true");
status = client->AlterCollectionProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</NextChannel>

<NextChannel action="include">

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AlterCollectionPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .AddProperty("mmap.enabled", "true");
status = client->AlterCollectionProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// Scale a loaded collection to two replicas across rg1 and rg2
// without releasing and reloading it. The keys are also available
// as the constants milvus::COLLECTION_REPLICA_NUMBER and
// milvus::COLLECTION_RESOURCE_GROUPS.
auto scale_request = milvus::AlterCollectionPropertiesRequest()
    .WithCollectionName(collection_name)
    .AddProperty("collection.replica.number", "2")
    .AddProperty("collection.resource_groups", "rg1,rg2");
status = client->AlterCollectionProperties(scale_request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

</NextChannel>
