---
title: "BulkImportResponse | C++"
slug: /cpp/cpp/DataImport-BulkImportResponse
sidebar_label: "BulkImportResponse"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Milvus の一括インポート REST エンドポイントによって返されるエンベロープです。サーバーの `code`/`message` と、エンドポイント固有の `data` ペイロードが含まれます。`CreateImportJobs()`、`GetImportJobProgress()`、`ListImportJobs()`、`CommitImport()`、および `AbortImport()` は、いずれも Status 呼び出しの `response` 出力パラメーターを通じてこの同じレスポンス型を返します。 | C++"
type: origin
token: shared-DataImport-BulkImportResponse
displayed_sidebar: cppSidebar

---

# BulkImportResponse

Milvus の一括インポート REST エンドポイントから返されるエンベロープです。サーバーの `code`/`message` と、エンドポイント固有の `data` ペイロードが含まれます。`CreateImportJobs()`、`GetImportJobProgress()`、`ListImportJobs()`、`CommitImport()`、および `AbortImport()` は、いずれも [Status](./Client-Status) 呼び出しの `response` 出力パラメーターを通じて、この同じレスポンス型を返します。

```cpp
class BulkImportResponse
```

**メソッド：**

- `const nlohmann::json& RawJson() const`

    生の JSON 本文を返します。

- `int64_t Code() const`

    REST エンベロープのコードを返します。

- `std::string Message() const`

    REST エンベロープのメッセージを返します。

- `const nlohmann::json& Data() const`

    REST エンベロープのデータオブジェクトを返します。

- `std::string JobId() const`

    該当する場合に、作成されたジョブ ID を返します。それ以外の場合は、空の文字列を返します。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
#include "milvus/BulkImport.h"
#include <iostream>

auto request = milvus::MilvusImportRequest()
    .WithApiKey("YOUR_CLUSTER_TOKEN")
    .WithCollectionName("demo")
    .WithFiles({{"backup/1.parquet", "backup/2.parquet"}});
milvus::BulkImportResponse response;
auto status = milvus::BulkImport::CreateImportJobs(
    "YOUR_CLUSTER_ENDPOINT", request, response);
if (status.IsOk() && response.Code() == 0) {
    std::cout << "job created: " << response.JobId() << std::endl;
}
```
