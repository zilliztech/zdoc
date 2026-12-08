---
title: "CommitImport() | C++"
slug: /cpp/cpp/DataImport-CommitImport
sidebar_label: "CommitImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "options.autocommit=false で作成した 2PC インポートジョブをコミットし、ステージングされたインポートデータを可視化します。 | C++"
type: docx
token: DvRYdqk6qonziIxPQlJcqZN9nBd
sidebar_position: 5
keywords: 
  - RAG
  - NLP
  - Neural Network
  - Deep Learning
  - zilliz
  - zilliz cloud
  - cloud
  - CommitImport()
  - cppv30
displayed_sidebar: cppSidebar

---

# CommitImport()

`auto_commit=false` で作成された 2 フェーズコミットのインポートジョブをコミットします。C++ SDK 3.0.4 以降では、型付き request/response オーバーロードが推奨されます。トランスポートの動作は [BulkImportConfig](./DataImport-BulkImportConfig) によって制御されます。従来の `nlohmann::json` オーバーロードは非推奨です。代わりに型付き request/response オーバーロードを使用してください。

```cpp
Status BulkImport::CommitImport(
    const std::string& url,
    const BaseDescribeImportRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithJobId(job_id);


milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CommitImport(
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

- `WithJobId(const std::string& job_id)`

    詳細を取得した後でコミットまたは中止する、ステージングされたインポートジョブを設定します。

- `SetJobId(const std::string& job_id)`

    詳細を取得した後でコミットまたは中止する、ステージングされたインポートジョブを設定します。

**戻り値:**

*[Status](./Client-Status)*

REST 呼び出しが成功したかどうかを示す [Status](./Client-Status) を返します。REST のエンベロープとペイロードは、[BulkImportResponse](./DataImport-BulkImportResponse) に格納されます。そのメンバーについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。HTTP トランスポートの失敗と REST エラーでは、OK 以外の [Status](./Client-Status) になります。パブリック API 呼び出しは例外をスローしません。`status.IsOk()`、`response.Code()`、`response.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 使用例\{#example}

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
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithJobId("import-job-id");
milvus::BulkImportResponse response;
status = milvus::BulkImport::CommitImport(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "2PC operation accepted\n";
}
```
