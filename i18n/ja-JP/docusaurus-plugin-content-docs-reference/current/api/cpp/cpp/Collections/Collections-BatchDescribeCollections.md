---
title: "BatchDescribeCollections() | C++"
slug: /cpp/cpp/Collections-BatchDescribeCollections
sidebar_label: "BatchDescribeCollections()"
beta: false
added_since: v2.6.3
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、複数のコレクションの完全な説明情報を 1 回の呼び出しで取得します。 | C++"
type: docx
token: IpztddRkJo1o6JxKNWHcPjO8n8f
sidebar_position: 8
keywords: 
  - ベクトル埋め込み
  - ベクトルストア
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - zilliz
  - zilliz cloud
  - cloud
  - BatchDescribeCollections()
  - cppv30
displayed_sidebar: cppSidebar

---

# BatchDescribeCollections()

この操作は、複数のコレクションの完全な説明情報を 1 回の呼び出しで取得します。

```cpp
Status BatchDescribeCollections(const BatchDescribeCollectionsRequest& request, BatchDescribeCollectionsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = BatchDescribeCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionNames(collection_names)
    .AddCollectionName(collection_name)
    .WithCollectionIDs(collection_ids)
    .AddCollectionID(collection_id);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    説明対象のコレクションを含むデータベースの名前を設定します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。

- `WithCollectionNames(std::vector<std::string>&& collection_names)`

    説明対象のコレクション名を設定します。

- `SetCollectionNames(std::vector<std::string>&& collection_names)`

    コレクション名を設定します。

- `AddCollectionName(const std::string& collection_name)`

    説明対象のコレクション名を 1 つ追加します。

- `WithCollectionIDs(std::vector<int64_t>&& collection_ids)`

    説明対象のコレクション ID を設定します。

- `SetCollectionIDs(std::vector<int64_t>&& collection_ids)`

    コレクション ID を設定します。

- `AddCollectionID(int64_t collection_id)`

    説明対象のコレクション ID を 1 つ追加します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。応答には、要求したコレクションの完全な説明情報が含まれます。

- **response** (*BatchDescribeCollectionsResponse*)

    - **Descs** (*const std::ベクトル&lt;CollectionDesc&gt;&*)

        コレクションの説明情報を取得します。各エントリは `CollectionDesc` で、そのメンバーはそれぞれのページで説明されています。
        詳細は、[CollectionDesc](./Collections-CollectionDesc) を参照してください。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で BatchDescribeCollections() を呼び出し、複数のコレクションの完全な説明情報を名前で 1 回のリクエストで取得します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::BatchDescribeCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithCollectionNames(std::move(collection_names))
    .AddCollectionName(collection_name);
milvus::BatchDescribeCollectionsResponse response;
status = client->BatchDescribeCollections(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto descs = response.Descs();
std::cout << "Described " << descs.size() << " collections" << std::endl;
```
