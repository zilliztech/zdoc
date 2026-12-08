---
title: "DropIndexProperties() | C++"
slug: /cpp/cpp/Management-DropIndexProperties
sidebar_label: "DropIndexProperties()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、インデックスから指定したプロパティを削除します。 | C++"
type: docx
token: P03PdoFAHoGTfxxA8AScr9CmnDc
sidebar_position: 6
keywords: 
  - DiskANN
  - Sparse ベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - クラウド
  - DropIndexProperties()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropIndexProperties()

この操作は、インデックスから指定したプロパティを削除します。

```cpp
Status DropIndexProperties(const DropIndexPropertiesRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DropIndexPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexName(index_name)
    .WithPropertyKeys(keys)
    .AddPropertyKey(key);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空のままにすると、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    インデックスを所有するコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithIndexName(const std::string& index_name)`

    プロパティを削除するインデックスの名前を設定します。現在、この API は index_name のみをサポートしています。

- `SetIndexName(const std::string& index_name)`

    インデックスの名前を設定します。現在、この API は index_name のみをサポートしています。

- `WithPropertyKeys(std::set<std::string>&& keys)`

    インデックスから削除するプロパティキーを設定します。右辺値参照で std::set&lt;std::string&gt; を受け取るため、その内容はリクエストに移動されます。

- `SetPropertyKeys(std::set<std::string>&& keys)`

    このインデックスから削除するキーを設定します。

- `AddPropertyKey(const std::string& key)`

    インデックスから削除するキーのセットに、単一のプロパティキーを追加します。

**戻り値：**

*[Status](./Client-Status)*

インデックスのプロパティが正常に削除されたかどうかを示す [Status](./Client-Status) を返します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

インデックスから mmap.enabled プロパティを削除するには、接続済みの MilvusClientV2 で DropIndexProperties() を呼び出します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DropIndexPropertiesRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexName(index_name)
    .AddPropertyKey("mmap.enabled");
status = client->DropIndexProperties(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
