---
title: "GetCollectionStats() | C++"
slug: /cpp/cpp/Collections-GetCollectionStats
sidebar_label: "GetCollectionStats()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、行数などコレクションの統計情報を取得します。現在返されるのは行数のみです。 | C++"
type: docx
token: V2TUd3ZWJoiv4LxTUFfc8H3Nnrc
sidebar_position: 26
keywords: 
  - Serverless ベクトル データベース
  - milvus オープンソース
  - milvus の仕組み
  - Zilliz ベクトル データベース
  - zilliz
  - zilliz cloud
  - cloud
  - GetCollectionStats()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetCollectionStats()

この操作は、行数などコレクションの統計情報を取得します。現在返されるのは行数のみです。

```cpp
Status GetCollectionStats(const GetCollectionStatsRequest& request, GetCollectionStatsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = GetCollectionStatsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。名前が空の場合は、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。コレクションの統計情報（現在は行数）は、レスポンスオブジェクトに含まれます。

- **response** (*GetCollectionStatsResponse*)

    - **Stats** (*const CollectionStat&*)

        コレクションの統計情報を取得します。`CollectionStat` には次のメンバーが含まれます。

        - **RowCount** (*uint64_t*)

            このコレクションの行数を返します。

        - **Name** (*const std::string&*)

            コレクション名を取得します。

        - **Statistics** (*const std::unordered_map&lt;std::string, std::string>&*)

            このコレクションの生の key/value 統計マップを取得します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で GetCollectionStats() を呼び出し、コレクションの統計情報を取得して、レスポンスから行数を読み取ります。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::GetCollectionStatsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name);
milvus::GetCollectionStatsResponse response;
status = client->GetCollectionStats(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Row count: " << response.Stats().RowCount() << std::endl;
```
