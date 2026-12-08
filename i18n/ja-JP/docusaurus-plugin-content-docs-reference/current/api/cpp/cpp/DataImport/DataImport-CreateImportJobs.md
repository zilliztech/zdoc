---
title: "CreateImportJobs() | C++"
slug: /cpp/cpp/DataImport-CreateImportJobs
sidebar_label: "CreateImportJobs()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、オブジェクトストレージに保存されたファイルから Milvus コレクションにデータを読み込むバルクインポートジョブを作成します。RESTful インポート API を介して Milvus サーバーと直接通信し、割り当てられたジョブ ID を含む JSON オブジェクトを返します。進行状況を監視するには、`GetImportJobProgress()` を使用します。 | C++"
type: docx
token: FdxMdw01eoWnXKx4Q4rcUh0unFf
sidebar_position: 1
keywords: 
  - hybrid ベクトル検索
  - 動画の重複排除
  - 動画類似検索
  - ベクトル検索
  - zilliz
  - zilliz cloud
  - cloud
  - CreateImportJobs()
  - cppv30
displayed_sidebar: cppSidebar

---

# CreateImportJobs()

ソースファイルからバルクインポートジョブを作成します。C++ SDK 3.0.4 以降では、型付きの request/response オーバーロードを使用することを推奨します。トランスポート動作は [BulkImportConfig](./DataImport-BulkImportConfig) で制御されます。従来の `nlohmann::json` オーバーロードは非推奨です。代わりに、型付きの request/response オーバーロードを使用してください。

```cpp
Status BulkImport::CreateImportJobs(
    const std::string& url,
    const BaseImportRequest<T>& request,
    BulkImportResponse& response,
    const BulkImportConfig& config = BulkImportConfig{})
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithDatabaseName("default")
    .WithCollectionName("demo")
    .WithOptions(nlohmann::json{{"timeout", 300}})
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});

milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CreateImportJobs(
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

- `WithCollectionName(const std::string& collection_name)`

    対象のコレクションを設定します。

- `SetCollectionName(const std::string& collection_name)`

    対象のコレクションを設定します。

- `WithPartitionName(const std::string& partition_name)`

    パーティションキーを持たないコレクションへのインポート時に、対象のパーティションを設定します。

- `SetPartitionName(const std::string& partition_name)`

    パーティションキーを持たないコレクションへのインポート時に、対象のパーティションを設定します。

- `WithOptions(nlohmann::json&& options)`

    タイムアウトの動作などのインポートオプションを設定します。

- `SetOptions(nlohmann::json&& options)`

    タイムアウトの動作などのインポートオプションを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    アプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    アプリケーションレベルの行レベルセキュリティプリンシパルを設定します。

- `WithSkipRLS(bool skip_rls)`

    行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `SetSkipRLS(bool skip_rls)`

    行レベルセキュリティの適用をバイパスするかどうかを設定します。

- `WithFiles(std::vector<std::vector<std::string>>&& files)`

    Milvus のインポートファイルを設定します。各内部ベクトルは、ソースパスの 1 バッチを表します。

- `SetFiles(std::vector<std::vector<std::string>>&& files)`

    Milvus のインポートファイルを設定します。各内部ベクトルは、ソースパスの 1 バッチを表します。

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
auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo")
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});
milvus::BulkImportResponse response;
status = milvus::BulkImport::CreateImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (!status.IsOk() || response.Code() != 0) {
    std::cout << response.Message() << '\n';
} else {
    std::cout << response.JobId() << '\n';
}
```
