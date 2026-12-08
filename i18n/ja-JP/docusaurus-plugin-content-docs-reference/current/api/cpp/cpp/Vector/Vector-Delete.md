---
title: "Delete() | C++"
slug: /cpp/cpp/Vector-Delete
sidebar_label: "Delete()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、フィルター式または ID 配列によってエンティティを削除します。 | C++"
type: docx
token: B9XjdA1Cgo0oBRxglOlcrlPan9e
sidebar_position: 1
keywords: 
  - マルチモーダルベクトルデータベース検索
  - Retrieval Augmented Generation
  - 大規模言語モデル
  - ベクトル化
  - zilliz
  - zilliz cloud
  - cloud
  - Delete()
  - cppv30
displayed_sidebar: cppSidebar

---

# Delete()

この操作は、フィルター式または ID 配列によってエンティティを削除します。

```cpp
Status Delete(const DeleteRequest& request, DeleteResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DeleteRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithFilter(filter)
    .WithFilterTemplates(value)
    .WithIDs(id_array);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースを使用します。

- `WithCollectionName(const std::string& collection_name)`

    コレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithPartitionName(const std::string& partition_name)`

    パーティションの名前を設定します。空の場合は、デフォルトのパーティションが適用されます。

- `SetPartitionName(const std::string& partition_name)`

    パーティション名を設定します。パーティション名が空の場合は、デフォルトのパーティションを使用します。

- `WithFilter(const std::string& filter)`

    フィルター式を設定します。

- `SetFilter(const std::string& filter)`

    フィルター式を設定します。

- `AddFilterTemplate(std::string key, nlohmann::json&& filter_template)`

    フィルターテンプレートを追加します。これは `WithFilter()` が設定されている場合にのみ有効です。フィルターテンプレートの詳細については、[このページ](https://milvus.io/docs/filtering-templating.md) を参照してください。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルターテンプレートを設定します。これは `WithFilter()` が設定されている場合にのみ有効です。フィルターテンプレートの詳細については、[このページ](https://milvus.io/docs/filtering-templating.md) を参照してください。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    フィルターテンプレートを設定します。フィルターが空でない場合にのみ有効です。

- `WithIDs(std::vector<int64_t>&& id_array)`

    整数の主キーのセットを設定します。これは `WithFilter()` が空の場合にのみ有効です。

- `SetIDs(std::vector<int64_t>&& id_array)`

    削除する整数の主キーを設定します。フィルターが空の場合にのみ有効です。

- `WithIDs(std::vector<std::string>&& id_array)`

    文字列の主キーのセットを設定します。これは `WithFilter()` が空の場合にのみ有効です。

- `SetIDs(std::vector<std::string>&& id_array)`

    削除する文字列の主キーを設定します。フィルターが空の場合にのみ有効です。

- `SetSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `WithSkipRLS(bool skip_rls)`

    このリクエストで行レベルセキュリティ（RLS）の適用をバイパスするかどうかを設定します。

- `SetRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

- `WithRLSPrincipal(const std::string& principal)`

    このリクエストのアプリケーションレベルの行レベルセキュリティ（RLS）プリンシパルを設定します。

**戻り値:**

*[Status](./Client-Status)* と *DeleteResponse*

成功したことを確認するには、`status.IsOk()` をチェックしてください。

### DmlResults\{#dmlresults}

このクラスは、データ変更操作（挿入、アップサート、削除）の結果を保持します。`InsertResponse`、`UpsertResponse`、または `DeleteResponse` の `Results()` を介してアクセスします。

```cpp
const DmlResults& results = response.Results();
```

**メソッド:**

- `const IDArray& IdArray() const`

    挿入、アップサート、または削除されたエンティティの ID です。自動 ID コレクションの場合、サーバーが挿入後にこの値を設定します。整数または文字列の ID の読み取り方法については、IDArray を参照してください。

- `uint64_t Timestamp() const`

    サーバー側の操作タイムスタンプです。後続の検索またはクエリ呼び出しで `guarantee_timestamp` として渡すことで、read-your-writes 整合性を確保できます。

- `uint64_t InsertCount() const`

    挿入された行数です。`InsertResponse` および `UpsertResponse` で設定されます。

- `uint64_t DeleteCount() const`

    削除された行数です。`DeleteResponse` および `UpsertResponse` で設定されます。

- `uint64_t UpsertCount() const`

    アップサートされた行数（新規挿入または既存の置換）です。`UpsertResponse` で設定されます。

- `int64_t Cost() const`

    サーバーから報告された操作コストを VCU 単位で返します。利用できない場合は -1 を返します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DeleteResponse resp_delete;
status = client->Delete(milvus::DeleteRequest()
                            .WithCollectionName(collection_name)
                            .WithPartitionName(partition_name)
                            .WithFilter(field_id + "== 5"),
                        resp_delete);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
