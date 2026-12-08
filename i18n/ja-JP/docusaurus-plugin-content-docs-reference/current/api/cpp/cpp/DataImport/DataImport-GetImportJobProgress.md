---
title: "GetImportJobProgress() | C++"
slug: /cpp/cpp/DataImport-GetImportJobProgress
sidebar_label: "GetImportJobProgress()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ジョブ ID を指定して、一括インポートジョブの現在の進行状況とステータスを取得します。インポートが完了した時点を判断するには、`CreateImportJobs()` を呼び出した後にこのメソッドをポーリングしてください。 | C++"
type: docx
token: NmxkduivloqgeXxVxOpcHydEnne
sidebar_position: 2
keywords: 
  - what is ベクトル db
  - what are ベクトル データベース
  - ベクトル データベース comparison
  - Faiss
  - zilliz
  - zilliz cloud
  - cloud
  - GetImportJobProgress()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetImportJobProgress()

一括インポートジョブの進行状況と状態を取得します。C++ SDK 3.0.4 以降では、型付き request/response オーバーロードが推奨されます。トランスポートの動作は [BulkImportConfig](./DataImport-BulkImportConfig) によって制御されます。従来の `nlohmann::json` オーバーロードは非推奨です。代わりに型付き request/response オーバーロードを使用してください。

```cpp
Status BulkImport::GetImportJobProgress(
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
auto status = milvus::BulkImport::GetImportJobProgress(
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

    詳細を取得するインポートジョブを設定します。

- `SetJobId(const std::string& job_id)`

    詳細を取得するインポートジョブを設定します。

**戻り値:**

*[Status](./Client-Status)*

REST 呼び出しが成功したかどうかを示す [Status](./Client-Status) を返します。REST エンベロープとペイロードは [BulkImportResponse](./DataImport-BulkImportResponse) に格納されます。そのメンバーについては、[BulkImportResponse](./DataImport-BulkImportResponse) を参照してください。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。HTTP トランスポートの失敗と REST エラーは、OK 以外の [Status](./Client-Status) を生成します。パブリック API 呼び出しでは例外はスローされません。`status.IsOk()`、`response.Code()`、`response.Message()` を確認してください。[Status](./Client-Status) を参照してください。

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
status = milvus::BulkImport::GetImportJobProgress(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << response.Data().dump() << '\n';
}
```
