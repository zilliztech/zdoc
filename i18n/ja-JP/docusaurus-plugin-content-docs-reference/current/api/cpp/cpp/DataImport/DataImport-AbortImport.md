---
title: "AbortImport() | C++"
slug: /cpp/cpp/DataImport-AbortImport
sidebar_label: "AbortImport()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "options.autocommit=false で作成された 2PC インポートジョブを中止し、ステージング済みのインポートデータを破棄します。 | C++"
type: docx
token: GUnjd6RiHooH3CxHbjOc81vInBf
sidebar_position: 4
keywords: 
  - knn
  - Image Search
  - LLMs
  - Machine Learning
  - zilliz
  - zilliz cloud
  - cloud
  - AbortImport()
  - cppv30
displayed_sidebar: cppSidebar

---

# AbortImport()

`auto_commit=false` で作成された 2PC インポートジョブを破棄します。C++ SDK 3.0.4 以降では、型付きの request/response オーバーロードを使用することを推奨します。トランスポート動作は [BulkImportConfig](./DataImport-BulkImportConfig) で制御されます。従来の `nlohmann::json` オーバーロードは非推奨です。代わりに、型付きの request/response オーバーロードを使用してください。

```cpp
Status BulkImport::AbortImport(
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
auto status = milvus::BulkImport::AbortImport(
    "YOUR_CLUSTER_ENDPOINT", request, response);
```

**リクエストメソッド:**

- `WithApiKey(const std::string& api_key)`

    REST API キーを設定します。Milvus の場合は、`username:password` を使用します。

- `SetApiKey(const std::string& api_key)`

    REST API キーを設定します。Milvus の場合は、`username:password` を使用します。

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベースを設定します。空の場合は、デフォルトのデータベースが選択されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベースを設定します。空の場合は、デフォルトのデータベースが選択されます。

- `WithJobId(const std::string& job_id)`

    詳細を取得してからコミットまたは中止する対象として、ステージング済みのインポートジョブを設定します。

- `SetJobId(const std::string& job_id)`

    詳細を取得してからコミットまたは中止する対象として、ステージング済みのインポートジョブを設定します。

**戻り値:**

*[Status](./Client-Status)*

REST 呼び出しが成功したかどうかを示す [Status](./Client-Status) を返します。REST エンベロープとペイロードは [BulkImportResponse](./DataImport-BulkImportResponse) に格納されます。そのメンバーについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。HTTP トランスポートの失敗と REST エラーは、OK 以外の [Status](./Client-Status) を生成します。パブリック API 呼び出しでは例外はスローされません。`status.IsOk()`、`response.Code()`、`response.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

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
auto request = milvus::MilvusDescribeImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithJobId("import-job-id");
milvus::BulkImportResponse response;
status = milvus::BulkImport::AbortImport(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "2PC operation accepted\n";
}
```
