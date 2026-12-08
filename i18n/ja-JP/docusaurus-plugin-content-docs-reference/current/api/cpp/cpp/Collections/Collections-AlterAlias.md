---
title: "AlterAlias() | C++"
slug: /cpp/cpp/Collections-AlterAlias
sidebar_label: "AlterAlias()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、既存のエイリアスを現在のコレクションからリクエストで指定したコレクションに再割り当てします。これにより、そのエイリアスを使用する検索およびクエリ呼び出しは、以降、新しいコレクションを対象とするようになります。 | C++"
type: docx
token: V2UCd9pXGobxHKxw10HcZBuQn8f
sidebar_position: 4
keywords: 
  - マルチモーダルベクトルデータベース検索
  - 検索拡張生成
  - 大規模言語モデル
  - ベクトル化
  - zilliz
  - zilliz cloud
  - cloud
  - AlterAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# AlterAlias()

この操作は、既存のエイリアスを現在のコレクションからリクエストで指定したコレクションに再割り当てします。これにより、そのエイリアスを使用する検索およびクエリ呼び出しは、以降、新しいコレクションを対象とするようになります。

```cpp
Status AlterAlias(const AlterAliasRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = AlterAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが使用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが使用されます。

- `WithCollectionName(const std::string& collection_name)`

    エイリアスの再割り当て先となるコレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithAlias(const std::string& alias)`

    変更するエイリアス名を設定します。

- `SetAlias(const std::string& alias)`

    エイリアス名を設定します。

**戻り値:**

*[Status](./Client-Status)*

エイリアスが正常に変更されたかどうかを示す [Status](./Client-Status) を返します。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

接続済みの MilvusClientV2 で AlterAlias() を呼び出し、エイリアスを別のコレクションに再割り当てします。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::AlterAliasRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithAlias(alias);
status = client->AlterAlias(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
