---
title: "CurrentUsedDatabase() | C++"
slug: /cpp/cpp/Client-CurrentUsedDatabase
sidebar_label: "CurrentUsedDatabase()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、現在使用中のデータベース名を返します。この API は、複数のデータベースを扱うシナリオで便利です。 | C++"
type: docx
token: ZmS3drufioCOIBxq3PSc26O7nie
sidebar_position: 5
keywords: 
  - ベクトルデータベース比較
  - Faiss
  - ビデオ検索
  - AI幻覚
  - zilliz
  - zilliz cloud
  - cloud
  - CurrentUsedDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# CurrentUsedDatabase()

現在使用中のデータベース名を返します。複数のデータベースを扱うシナリオで便利な API です。

```cpp
Status CurrentUsedDatabase(std::string& db_name)
```

**パラメータ:**

- **db_name** (*std::string&*)

    現在使用中のデータベース名を格納する変数を指定します。

## リクエスト構文\{#request-syntax}

```cpp
std::string db_name;
auto status = client->CurrentUsedDatabase(db_name);
```

**リクエストメソッド:**

該当しません。この操作にはリクエストオブジェクトはありません。

**戻り値:**

*[Status](./Client-Status)*

処理の成否を確認するには、`status.IsOk()` を参照してください。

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

std::string current_db_name;
client->CurrentUsedDatabase(current_db_name);
std::cout << "Current in-used database: " << current_db_name << std::endl;
```
