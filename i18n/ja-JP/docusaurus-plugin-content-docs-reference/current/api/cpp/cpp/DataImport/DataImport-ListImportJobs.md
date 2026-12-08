---
title: "ListImportJobs() | C++"
slug: /cpp/cpp/DataImport-ListImportJobs
sidebar_label: "ListImportJobs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、特定のコレクションに関連付けられているすべての一括インポートジョブの一覧を取得します。過去および進行中のインポート操作の監査に役立ちます。 | C++"
type: docx
token: Ls7kdwtuJoZfVUx1N3vc5tkznuh
sidebar_position: 3
keywords: 
  - オープンソースベクトルデータベース
  - ベクトルインデックス
  - オープンソースベクトルデータベース
  - オープンソースベクトルDB
  - zilliz
  - zilliz cloud
  - cloud
  - ListImportJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListImportJobs()

コレクションの一括インポートジョブを一覧表示します。C++ SDK 3.0.4 以降では、型付き request/response オーバーロードが推奨されます。トランスポートの動作は [BulkImportConfig](./DataImport-BulkImportConfig) によって制御されます。従来の `nlohmann::json` オーバーロードは非推奨です。代わりに型付き request/response オーバーロードを使用してください。

```cpp
Status BulkImport::ListImportJobs(
    const std::string& url,
    const BaseListImportJobsRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::MilvusListImportJobsRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithCollectionName("demo");

milvus::BulkImportResponse response;
auto status = milvus::BulkImport::ListImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
```

**リクエストメソッド：**

- `WithApiKey(const std::string& api_key)`

    REST API キーを設定します。Milvus の場合は、`username:password` を使用します。

- `SetApiKey(const std::string& api_key)`

    REST API キーを設定します。Milvus の場合は、`username:password` を使用します。

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベースを設定します。空の場合は、デフォルトのデータベースが選択されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベースを設定します。空の場合は、デフォルトのデータベースが選択されます。

- `WithCollectionName(const std::string& collection_name)`

    インポートジョブの一覧表示対象となるコレクションを設定します。

- `SetCollectionName(const std::string& collection_name)`

    インポートジョブの一覧表示対象となるコレクションを設定します。

**戻り値:**

*[Status](./Client-Status)*

REST 呼び出しが成功したかどうかを示す [Status](./Client-Status) を返します。REST のエンベロープとペイロードは、[BulkImportResponse](./DataImport-BulkImportResponse) に格納されます。そのメンバーについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。HTTP トランスポートの失敗と REST エラーでは、OK 以外の [Status](./Client-Status) になります。パブリック API 呼び出しは例外をスローしません。`status.IsOk()`、`response.Code()`、`response.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include "milvus/BulkImport.h"
#include <iostream>

auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
auto request = milvus::MilvusListImportJobsRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo");
milvus::BulkImportResponse response;
status = milvus::BulkImport::ListImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << response.Data().dump() << '\n';
}
```
