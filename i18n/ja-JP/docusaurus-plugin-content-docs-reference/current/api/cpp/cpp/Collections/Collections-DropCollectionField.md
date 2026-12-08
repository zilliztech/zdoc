---
title: "DropCollectionField() | C++"
slug: /cpp/cpp/Collections-DropCollectionField
sidebar_label: "DropCollectionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "既存のコレクションからフィールドを削除します。 | C++"
type: docx
token: Qgmsdk9v3oAOXlxlx0nc1svZn2b
sidebar_position: 36
keywords: 
  - Milvus ベンチマーク
  - マネージド Milvus
  - Serverless ベクトルデータベース
  - Milvus オープンソース
  - Zilliz
  - Zilliz Cloud
  - クラウド
  - DropCollectionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropCollectionField()

既存のコレクションからフィールドを削除します。

```cpp
Status DropCollectionField(const DropCollectionFieldRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DropCollectionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithFieldName(std::string field_name)`

    削除するフィールドの名前を設定します。

- `SetFieldName(std::string field_name)`

    削除するフィールドの名前を設定します。

- `WithFieldID(int64_t field_id)`

    削除するフィールドの ID を設定します。

- `SetFieldID(int64_t field_id)`

    削除するフィールドの ID を設定します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

C++ SDK で DropCollectionField() の使用例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::DropCollectionFieldRequest();
util::CheckStatus(client->DropCollectionField(request));
```
