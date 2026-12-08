---
title: "GetServerVersion() | C++"
slug: /cpp/cpp/Client-GetServerVersion
sidebar_label: "GetServerVersion()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、Zilliz Cloud サーバーのバージョンを返します。 | C++"
type: docx
token: VgZtdAUzyoJplBxYfdMc1OGonng
sidebar_position: 8
keywords: 
  - ビデオ検索
  - AIハルシネーション
  - AIエージェント
  - セマンティック検索
  - zilliz
  - zilliz cloud
  - cloud
  - GetServerVersion()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetServerVersion()

この操作は、Milvus サーバーのバージョンを返します。

```cpp
Status GetServerVersion(std::string& version)
```

**パラメータ:**

- **version** (*std::string&*)

    返されるサーバーのバージョン番号を格納する変数を指定します。

## リクエスト構文\{#request-syntax}

```cpp
auto status = client->GetServerVersion(version);
```

**リクエストメソッド:**

該当しません。この操作はバージョンを `std::string` 出力引数に書き込み、リクエストオブジェクトはありません。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、処理の成否を判定します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を介して報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細を確認するには、`status.IsOk()` と `status.Message()` を調べてください。[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

std::string version;
status = client->GetServerVersion(version);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
std::cout << "The milvus server version is: " << version << std::endl;
```
