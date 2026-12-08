---
title: "ListCollections() | C++"
slug: /cpp/cpp/Collections-ListCollections
sidebar_label: "ListCollections()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、各コレクションの概要情報を含むすべてのコレクションの一覧を返します。 | C++"
type: docx
token: A5FAdLCowoBG4sxh5vEcRH0Nnkb
sidebar_position: 29
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - cloud
  - ListCollections()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListCollections()

この操作は、各コレクションの概要情報を含むすべてのコレクションの一覧を返します。

```cpp
Status ListCollections(const ListCollectionsRequest& request, ListCollectionsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListCollectionsRequest()
    .WithDatabaseName(db_name)
    .WithOnlyShowLoaded(only_show_loaded);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    データベース名を設定します。データベース名が空の場合は、デフォルトのデータベースのコレクションを一覧表示します。

- `WithOnlyShowLoaded(bool only_show_loaded)`

    ロード済みのコレクションのみを表示するか、すべてのコレクションを表示するかを指定するフラグを設定します。デフォルト: `false`。

- `SetOnlyShowLoaded(bool only_show_loaded)`

    ロード済みのコレクションのみを表示するか、すべてのコレクションを表示するかを指定するフラグを設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。コレクションの一覧とその概要情報は、レスポンスオブジェクトに格納されます。

- **response** (*ListCollectionsResponse*)

    - **CollectionInfos** (*const std::ベクトル&lt;CollectionInfo&gt;&*)

        コレクションの概要情報を取得します。後述の `### CollectionInfo` セクションを参照してください。

    - **CollectionNames** (*const std::ベクトル&lt;std::string&gt;&*)

        コレクション名を取得します。

### CollectionInfo\{#collectioninfo}

このクラスは、一覧結果内の 1 つのコレクションに関する概要情報を保持します。`ListCollectionsResponse::CollectionInfos()` は、`std::vector<CollectionInfo>` の型エイリアスである `CollectionsInfo` の値を返します。

```cpp
CollectionInfo();
CollectionInfo(std::string collection_name, int64_t collection_id, uint64_t create_time);

using CollectionsInfo = std::vector<CollectionInfo>;
```

**メソッド:**

- `const std::string& Name() const`

    コレクションの名前。

- `int64_t ID() const`

    サーバーによって割り当てられたコレクションの内部 ID。

- `uint64_t CreatedTime() const`

    コレクションが作成されたときの UTC タイムスタンプ（マイクロ秒単位）。

- `uint64_t MemoryPercentage() const`

    非推奨です。常に `0` を返します。ロードの進行状況を確認するには、代わりに `GetLoadState()` を使用してください。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::ListCollectionsResponse resp_list_coll;
status = client->ListCollections(
    milvus::ListCollectionsRequest()
        .WithDatabaseName(db_name), 
    resp_list_coll
);

if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "\nCollections:" << std::endl;
for (auto& name : resp_list_coll.CollectionNames()) {
    std::cout << "\t" << name << std::endl;
}
```
