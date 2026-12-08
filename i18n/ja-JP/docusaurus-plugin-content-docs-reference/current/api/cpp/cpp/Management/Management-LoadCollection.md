---
title: "LoadCollection() | C++"
slug: /cpp/cpp/Management-LoadCollection
sidebar_label: "LoadCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作は、コレクションのデータをクエリノードの CPU とメモリに読み込みます。リクエストが同期モードの場合、この操作はコレクションのロード進捗を確認し、コレクションがクエリノードに完全に読み込まれるまで待機します。それ以外の場合は、すぐに戻ります。 | C++"
type: docx
token: TqIzdhIkFoR8KYxBXfscml0Ln8c
sidebar_position: 18
keywords: 
  - NLP 検索
  - LLM ハルシネーション
  - マルチモーダル検索
  - ベクトル検索アルゴリズム
  - zilliz
  - Zilliz Cloud
  - クラウド
  - LoadCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# LoadCollection()

この操作は、コレクションのデータをクエリノードの CPU とメモリに読み込みます。リクエストが同期モードの場合、この操作はコレクションのロード進捗を確認し、コレクションがクエリノードに完全に読み込まれるまで待機します。それ以外の場合は、すぐに戻ります。

```cpp
Status LoadCollection(const LoadCollectionRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = LoadCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithSync(sync)
    .WithReplicaNum(replica_num)
    .WithTimeoutMs(timeout_ms)
    .WithRefresh(refresh)
    .WithLoadFields(load_fields)
    .WithSkipDynamicField(skip_dynamic_field)
    .WithTargetResourceGroups(target_resource_groups)
    .WithLoadPriority(load_priority);
```

**リクエストメソッド：**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `WithCollectionName(const std::string& collection_name)`

    対象のコレクションの名前を設定します。

- `SetCollectionName(const std::string& collection_name)`

    コレクション名を設定します。

- `WithSync(bool sync)`

    同期モードを設定します。デフォルト値は **True** です。

    - **True**: コレクションが完全に読み込まれるまで待機します。

    - **False**: コレクションが完全に読み込まれたかどうかに関係なく、すぐに戻ります。

- `SetSync(bool sync)`

    同期モードを設定します。デフォルト値は true です。True の場合、コレクションが完全に読み込まれるまで待機します。False の場合、コレクションが完全に読み込まれたかどうかに関係なく、すぐに戻ります。

- `WithReplicaNum(int64_t replica_num)`

    レプリカ数を設定します。

- `SetReplicaNum(int64_t replica_num)`

    レプリカ数を設定します。

- `WithTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。このパラメーターは、この操作が同期モードで動作する場合にのみ有効です。

    `TimeoutMs` が 0 に設定されている場合、この操作は `GetLoadingProgress()` を繰り返し呼び出して、コレクションがメモリに完全に読み込まれるまでロード状態を確認します。`TimeoutMs` が 0 より大きい場合、この操作は指定された期間後にループを終了し、タイムアウトを示すステータスを返します。

- `SetTimeoutMs(int64_t timeout_ms)`

    タイムアウトをミリ秒単位で設定します。デフォルト値は 60000 ms です。Sync() が true の場合にのみ機能します。WaitFlushedMs が 0 の場合、LoadCollection() は GetLoadingProgress() を呼び出して、コレクションがメモリに完全に読み込まれるまでロード状態を確認します。WaitFlushedMs が 0 より大きい場合、LoadCollection() は一定期間後にループを終了し、処理がタイムアウトしたことを示すステータスを返します。

- `WithRefresh(bool refresh)`

    リフレッシュオプションを設定します。デフォルト値は **False** です。このパラメーターは、一括インポートインターフェースによって新しいセグメントが生成された場合に適用されます。

    - **True**: 一括インポートインターフェースから新しく生成されたセグメントを読み込みます。

    - **False**: 一括インポートインターフェースから新しく生成されたセグメントを無視します。

- `SetRefresh(bool refresh)`

    リフレッシュオプションを設定します。一括インポートインターフェースによって新しいセグメントが生成された場合に有効になります。True: 一括インポートインターフェースから新しく生成されたセグメントを読み込みます。False: 一括インポートインターフェースから新しく生成されたセグメントを無視します。

- `WithLoadFields(const std::set<std::string>& load_fields)`

    ロードするフィールドを設定します。

- `SetLoadFields(const std::set<std::string>& load_fields)`

    ロードするフィールドを設定します。

- `AddLoadField(const std::string& field_name)`

    ロードするフィールドを追加します。

- `WithSkipDynamicField(bool skip_dynamic_field)`

    動的フィールドのロードをスキップするかどうかです。デフォルト値は **False** です。

- `SetSkipDynamicField(bool skip_dynamic_field)`

    動的フィールドのロードをスキップするオプションを設定します。

- `WithTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    対象のリソースグループを設定します。

- `SetTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    対象のリソースグループを設定します。

- `WithLoadPriority(const std::string& load_priority)`

    コレクションのロード優先度を設定します。低優先度を選択するには `"low"` を設定します。その他の値（`"high"` を含む）はすべてデフォルトで高優先度になります。

- `SetLoadPriority(const std::string& load_priority)`

    ロード優先度を設定します。コレクションのロード優先度です。低優先度を選択するには "low" を設定します。その他の値（"high" を含む）はすべてデフォルトで高優先度になります。

**戻り値：**

*[Status](./Client-Status)*

成功したことを確認するには、`status.IsOk()` を確認してください。

**エラーハンドリング：**

- **[Status](./Client-Status)**

    失敗は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadCollection(
    milvus::LoadCollectionRequest()
        .WithCollectionName(collection_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
