---
title: "Compact() | C++"
slug: /cpp/cpp/Management-Compact
sidebar_label: "Compact()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、Compaction を手動でトリガーします。通常は、Milvus が内部で自動的に Compaction をトリガーするため、この操作を実行する必要はありません。主にメンテナンスやデバッグの目的で使用します。 | C++"
type: docx
token: A1ePdfCEZo4ZX1xqZtVcKUcxnfE
sidebar_position: 2
keywords: 
  - ベクトル埋め込みとは
  - ベクトルデータベースチュートリアル
  - ベクトルデータベースの仕組み
  - ベクトルDB比較
  - zilliz
  - zilliz cloud
  - クラウド
  - Compact()
  - cppv30
displayed_sidebar: cppSidebar

---

# Compact()

この操作では、Compaction を手動でトリガーします。通常は、Milvus が内部で自動的に Compaction をトリガーするため、この操作を実行する必要はありません。主にメンテナンスやデバッグの目的で使用します。

```cpp
Status Compact(const CompactRequest& request, CompactResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = CompactRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithClusteringCompaction(clustering_compaction)
    .WithTargetSize(target_size)
    .WithTargetSizeUnit(unit)
    .WithIsL0(is_l0);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合は、デフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    コレクションを作成するデータベース名を設定します。

- `WithCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `SetCollectionName(const std::string& collection_name)`

    Compaction の対象となるコレクション名を設定します。

- `WithClusteringCompaction(bool clustering_compaction)`

    クラスタリング Compaction フラグを設定します。

    - **True**：クラスタリング Compaction を実行し、クラスタリングキーが存在しない場合はエラーを報告します。

    - **False**：通常の Compaction を実行します。

- `SetClusteringCompaction(bool clustering_compaction)`

    クラスタリング Compaction フラグを設定します。

- `WithTargetSize(int64_t target_size)`

    Compaction プランニングのターゲットセグメントサイズを、`WithTargetSizeUnit()` で設定した単位で指定します。出力セグメントのサイズを調整するには、0 より大きい値を使用します。

- `SetTargetSize(int64_t target_size)`

    TargetSizeUnit() で返される単位でターゲットセグメントサイズを設定します。0 を指定すると、サーバーのデフォルト値が使用されます。

- `WithTargetSizeUnit(const std::string& unit)`

    ターゲットセグメントサイズの単位を設定します。サポートされる値は `"b"`、`"kb"`、`"mb"`、`"gb"`、`"tb"`、`"pb"` です。デフォルトは `"mb"` です。

- `SetTargetSizeUnit(const std::string& unit)`

    ターゲットセグメントサイズの単位を設定します。サポートされる値は "b"、"kb"、"mb"、"gb"、"tb"、"pb" です。デフォルトは "mb" です。

- `WithIsL0(bool is_l0)`

    L0 Compaction フラグを設定します。`true` の場合は L0 セグメントのみを対象に Compaction を実行し、`false` の場合は通常の Compaction を実行します。

- `SetIsL0(bool is_l0)`

    L0 Compaction フラグを設定します。True：L0 セグメントのみを対象に Compaction を実行します。False：通常の Compaction を実行します。

**戻り値：**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。Compaction ID とプラン数はレスポンスオブジェクトに格納されます。

- **response** (*CompactResponse*)

    - **CompactionID** (*int64_t*)

        Compaction アクションの ID を取得します。

    - **CompactionPlanCount** (*int64_t*)

        Compaction のプラン数を取得します。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::CompactResponse response;
status = client->Compact(
    milvus::CompactRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Compaction ID: " << response.CompactionID() << std::endl;
```
