---
title: "DescribeDatabase() | C++"
slug: /cpp/cpp/Database-DescribeDatabase
sidebar_label: "DescribeDatabase()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、プロパティを含むデータベースの詳細情報を返します。 | C++"
type: docx
token: ZNfkd4vqOoG9RexySyicxncBnzf
sidebar_position: 3
keywords: 
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - Retrieval Augmented Generation
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeDatabase()

この操作は、プロパティを含むデータベースの詳細情報を返します。

```cpp
Status DescribeDatabase(const DescribeDatabaseRequest& request, DescribeDatabaseResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DescribeDatabaseRequest()
    .WithDatabaseName(db_name);
```

**リクエストメソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースを使用します。

**戻り値:**

*[Status](./Client-Status)* と *DescribeDatabaseResponse*

`status.IsOk()` を確認して、成功したかどうかを判定します。

### DatabaseDesc\{#databasedesc}

このクラスは、Milvus データベースのメタデータを表します。`DescribeDatabaseResponse` オブジェクトに対して `Desc()` を呼び出すことで返されます。

```cpp
const DatabaseDesc& desc = response.Desc();
```

**メソッド:**

- `const std::string& Name() const`

    データベースの名前。

- `int64_t ID() const`

    サーバーによって割り当てられたデータベース ID。

- `const std::unordered_map<std::string, std::string>& Properties() const`

    データベースレベルのプロパティ（キーと値のペア）。

- `uint64_t CreatedTime() const`

    データベース作成時の UTC タイムスタンプ（マイクロ秒）。

**エラー処理:**

- **[Status](./Client-Status)**

    障害は返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DescribeDatabaseResponse resp_desc_db;
status = client->DescribeDatabase(
    milvus::DescribeDatabaseRequest()
        .WithDatabaseName(my_db_name), 
    resp_desc_db
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "database.replica.number = " << resp_desc_db.Desc().Properties().at("database.replica.number")
          << std::endl;
```
