---
title: "ListRoles() | C++"
slug: /cpp/cpp/Authentication-ListRoles
sidebar_label: "ListRoles()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ロールの一覧を返します。 | C++"
type: docx
token: Syt3dskDpo3VcQxMu43cXcBFnre
sidebar_position: 14
keywords: 
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - zilliz
  - zilliz cloud
  - cloud
  - ListRoles()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListRoles()

この操作は、ロールの一覧を返します。

```cpp
Status ListRoles(const ListRolesRequest& request, ListRolesResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListRolesRequest();
```

**リクエストメソッド:**

このリクエストにはビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。ロール名の一覧は、レスポンスオブジェクトに格納されます。

- **response** (*ListRolesResponse*)

    - **RoleNames** (*const std::ベクトル&lt;std::string&gt;&*)

        ロール名を取得します。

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

milvus::ListRolesRequest request;
milvus::ListRolesResponse response;
status = client->ListRoles(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
