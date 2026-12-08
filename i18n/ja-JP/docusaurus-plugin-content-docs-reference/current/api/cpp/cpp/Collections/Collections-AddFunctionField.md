---
title: "AddFunctionField() | C++"
slug: /cpp/cpp/Collections-AddFunctionField
sidebar_label: "AddFunctionField()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "既存のコレクションに、BM25 スパースベクトルまたは MinHash バイナリベクトル関数を基盤とするフィールドを追加します。 | C++"
type: docx
token: TcF2doHmuoNHsKxRRJbcsYevnph
sidebar_position: 35
keywords: 
  - ビデオ検索
  - AIハルシネーション
  - AIエージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - cloud
  - AddFunctionField()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddFunctionField()

既存のコレクションに、BM25 スパースベクトルまたは MinHash バイナリベクトル関数を基盤とするフィールドを追加します。

```cpp
Status AddFunctionField(const AddFunctionFieldRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AddFunctionFieldRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithField(field_schema)
    .WithFunction(function)
    .WithIndex(index_desc);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithField(FieldSchema&& field_schema)`

    関数によって生成される出力フィールドのスキーマを設定します。

- `SetField(FieldSchema&& field_schema)`

    関数の出力フィールドのスキーマを設定します。BM25 では SPARSE_FLOAT_VECTOR が必須で、MinHash では BINARY_VECTOR が必須です。

- `WithFunction(const FunctionPtr& function)`

    フィールドを支える関数（例：BM25 トークナイザー）を設定します。

- `SetFunction(const FunctionPtr& function)`

    追加する関数を設定します。AddFunctionField では現在、BM25 関数と MinHash 関数をサポートしています。

- `WithIndex(IndexDesc&& index)`

    新しいフィールドにバインドするインデックス記述子を設定します。

- `SetIndex(IndexDesc&& index)`

    関数の出力フィールドにバインドするインデックスを設定します。このバインドされたインデックスは必須で、明示的なインデックスタイプを使用する必要があります。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換し、パブリック API 呼び出しでは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

C++ SDK を使用した AddFunctionField() の使用例を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
util::CheckStatus(client->Connect(connect_param));

auto request = milvus::AddFunctionFieldRequest();
util::CheckStatus(client->AddFunctionField(request));
```
