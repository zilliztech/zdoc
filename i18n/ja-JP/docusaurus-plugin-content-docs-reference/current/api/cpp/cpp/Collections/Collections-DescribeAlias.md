---
title: "DescribeAlias() | C++"
slug: /cpp/cpp/Collections-DescribeAlias
sidebar_label: "DescribeAlias()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、エイリアスの詳細情報を返します。 | C++"
type: docx
token: WGXadLPOjobTmnxp0oacSo1znEf
sidebar_position: 17
keywords: 
  - 最近傍検索
  - Agentic RAG
  - RAG LLM アーキテクチャ
  - プライベート LLM
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeAlias()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeAlias()

この操作は、エイリアスの詳細情報を返します。

```cpp
Status DescribeAlias(const DescribeAliasRequest& request, DescribeAliasResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DescribeAliasRequest()
    .WithDatabaseName(db_name)
    .WithAlias(alias);
```

**リクエスト メソッド:**

- `WithDatabaseName(const std::string& db_name)`

    対象のデータベース名を設定します。空の場合はデフォルトのデータベースが適用されます。

- `SetDatabaseName(const std::string& db_name)`

    コレクションを作成するデータベースの名前を設定します。

- `WithAlias(const std::string& alias)`

    エイリアス名を設定します。

- `SetAlias(const std::string& alias)`

    エイリアス名を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。エイリアスの説明は、レスポンスオブジェクトに格納されます。

- **response** (*DescribeAliasResponse*)

    - **Desc** (*const AliasDesc&*)

        エイリアスの説明を取得します。以下のメンバーは `AliasDesc` に属します。

        - **CollectionName** (*const std::string&*)

            エイリアスに関連付けられたコレクションの名前です。

        - **DatabaseName** (*const std::string&*)

            エイリアスが属するデータベースの名前です。

        - **Name** (*const std::string&*)

            エイリアス名です。

**エラー処理：**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DescribeAliasResponse response;
status = client->DescribeAlias(
    milvus::DescribeAliasRequest()
        .WithAlias("my_alias"),
    response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "Alias: " << response.Desc().Name()
          << ", Collection: " << response.Desc().CollectionName() << std::endl;
```
