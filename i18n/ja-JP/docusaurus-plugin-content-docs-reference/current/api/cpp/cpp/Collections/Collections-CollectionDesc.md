---
title: "CollectionDesc | C++"
slug: /cpp/cpp/Collections-CollectionDesc
sidebar_label: "CollectionDesc"
beta: false
added_since: v2.6.1
last_modified: FALSE
deprecate_since: false
notebook: false
description: "このクラスは、コレクションの完全なスキーマとランタイムメタデータを表します。`Desc()` を `DescribeCollectionResponse` オブジェクトに対して呼び出すことで取得できます。 | C++"
type: docx
token: QZ7hdS2KRofUiYx9c8TcMXkknPc
sidebar_position: 9
keywords: 
  - ベクトルインデックス
  - ベクトルデータベース open source
  - open source ベクトル db
  - ベクトルデータベース example
  - zilliz
  - zilliz cloud
  - cloud
  - CollectionDesc
  - cppv30
displayed_sidebar: cppSidebar

---

# CollectionDesc

このクラスは、コレクションの完全なスキーマとランタイムメタデータを表します。`Desc()` を `DescribeCollectionResponse` オブジェクトに対して呼び出すことで取得できます。

```cpp
const CollectionDesc& desc = response.Desc();
```

**メソッド:**

- `const std::string& DatabaseName() const`

    コレクションが属するデータベース名。

- `const std::string& CollectionName() const`

    コレクション名。

- `const std::string& Description() const`

    コレクションの説明文（人間が読める形式）。

- `int64_t NumShards() const`

    コレクションのシャード数。

- `const CollectionSchema& Schema() const`

    フィールド定義と動的フィールド設定を含む、コレクションのスキーマです。詳細は、[CollectionSchema](./Collections-CollectionSchema) を参照してください。

- `int64_t ID() const`

    サーバーによって割り当てられたコレクション ID。

- `const std::vector<std::string>& Alias() const`

    このコレクションに設定されたエイリアスの一覧。

- `uint64_t CreatedTime() const`

    コレクション作成時の UTC タイムスタンプ（マイクロ秒単位）。

- `uint64_t UpdateTime() const`

    最終スキーマ更新時の UTC タイムスタンプ（マイクロ秒単位）。

- `const std::unordered_map<std::string, std::string>& Properties() const`

    コレクションレベルのプロパティをキーと値のペアで保持します（例：TTL 設定など）。

- `const std::string& ExternalSource() const`

    外部コレクションの外部データソースです。

- `const nlohmann::json& ExternalSpec() const`

    外部コレクションの外部ファイル仕様です。

- `ConsistencyLevel GetConsistencyLevel() const`

    コレクションの整合性レベルです。

- `int64_t NumPartitions() const`

    コレクションのパーティション数です。パーティションキーを指定してコレクションを作成した場合にのみ有効です。

## 例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
using namespace milvus;

auto client = MilvusClientV2::Create();
client->Connect(ConnectParam("YOUR_CLUSTER_ENDPOINT").WithToken("YOUR_CLUSTER_TOKEN"));

DescribeCollectionResponse response;
auto status = client->DescribeCollection(
    DescribeCollectionRequest()
        .WithCollectionName("my_collection"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

const CollectionDesc& desc = response.Desc();
std::cout << "Name:   " << desc.CollectionName() << "\n"
          << "ID:     " << desc.ID() << "\n"
          << "Shards: " << desc.NumShards() << "\n"
          << "Fields: " << desc.Schema().Fields().size() << "\n";
```
