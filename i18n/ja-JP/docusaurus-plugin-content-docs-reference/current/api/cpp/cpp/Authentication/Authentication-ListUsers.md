---
title: "ListUsers() | C++"
slug: /cpp/cpp/Authentication-ListUsers
sidebar_label: "ListUsers()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ユーザー名の一覧を返します。 | C++"
type: docx
token: NSvXdtRoioS4NKxdjANcGFd9nrc
sidebar_position: 15
keywords: 
  - Dense embedding
  - Faiss ベクトルデータベース
  - Chroma ベクトルデータベース
  - nlp search
  - zilliz
  - zilliz cloud
  - cloud
  - ListUsers()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListUsers()

ユーザー名の一覧を取得します。

```cpp
Status ListUsers(const ListUsersRequest& request, ListUsersResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListUsersRequest();
```

**リクエストメソッド:**

このリクエストには、ビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。ユーザー名の一覧は、レスポンスオブジェクトに含まれます。

- **response** (*ListUsersResponse*)

    - **UserNames** (*const std::ベクトル&lt;std::string&gt;&*)

        ユーザー名を取得します。

**エラー処理:**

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

milvus::ListUsersRequest request;
milvus::ListUsersResponse response;
status = client->ListUsers(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
