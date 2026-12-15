---
title: "RefreshExternalCollection() | C++"
slug: /cpp/cpp/Collections-RefreshExternalCollection
sidebar_label: "RefreshExternalCollection()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、外部コレクションのリフレッシュジョブを開始します。外部データが変更された後、コレクションメタデータをリフレッシュする必要がある場合に使用します。 | C++"
type: docx
token: BRFNded7LoGTfJxgz9kcq20Vnmg
sidebar_position: 41
keywords: 
  - ベクトル検索
  - kNN アルゴリズム
  - HNSW
  - 非構造化データとは
  - zilliz
  - Zilliz Cloud
  - クラウド
  - RefreshExternalCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# RefreshExternalCollection()

この操作は、外部コレクションのリフレッシュジョブを開始します。外部データが変更された後、コレクションメタデータをリフレッシュする必要がある場合に使用します。

```cpp
Status RefreshExternalCollection(const RefreshExternalCollectionRequest& request, RefreshExternalCollectionResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::RefreshExternalCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithExternalSource("s3")
    .WithExternalSpec({{"bucket", "milvus-data"}, {"path", "collections/book"}});
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定し、空の場合はデフォルトデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    リフレッシュする外部コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithExternalSource(const std::string& external_source)`

    外部ソース URI を設定します。

    `external_source` と `external_spec` は一緒に指定するか、両方とも省略してください。両方を省略した場合、リフレッシュは永続化されたソースと仕様を再利用します。

- `SetExternalSource(const std::string& external_source)`

    外部データソース（例：S3 パス）を設定します。

- `WithExternalSpec(const nlohmann::json& external_spec)`

    外部ソースの仕様を JSON として設定します（例：`format`）。`format` に指定できる値は、`parquet`、`vortex`、`lance-table`、`iceberg-table`、`milvus-table` です。`milvus-table` の場合は、`external_source` に Milvus スナップショットメタデータの JSON パスを設定します（例：`s3://bucket/snapshots/{collection_id}/metadata/{snapshot_id}.json`）。

- `SetExternalSpec(const nlohmann::json& external_spec)`

    外部ファイルの仕様を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。リフレッシュジョブ ID はレスポンスオブジェクトに含まれます。

- **response** (*RefreshExternalCollectionResponse*)

    - **JobID** (*int64_t*)

        リフレッシュジョブの識別子を取得します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::RefreshExternalCollectionRequest()
    .WithExternalSource("s3")
    .WithExternalSpec({{"bucket", "milvus-data"}, {"path", "collections/book"}});
milvus::RefreshExternalCollectionResponse response;
status = client->RefreshExternalCollection(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
