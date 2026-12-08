---
title: "ListPrivilegeGroups() | C++"
slug: /cpp/cpp/Authentication-ListPrivilegeGroups
sidebar_label: "ListPrivilegeGroups()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、すべての権限グループの一覧を返します。 | C++"
type: docx
token: JzwFd9yZqozzWdxQrHjcm8jynjc
sidebar_position: 13
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - cloud
  - ListPrivilegeGroups()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListPrivilegeGroups()

この操作は、すべての権限グループの一覧を返します。

```cpp
Status ListPrivilegeGroups(const ListPrivilegeGroupsRequest& request, ListPrivilegeGroupsResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = ListPrivilegeGroupsRequest();
```

**リクエストメソッド:**

このリクエストには、ビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。権限グループの一覧は、レスポンスオブジェクトに含まれます。

- **response** (*ListPrivilegeGroupsResponse*)

    - **Groups** (*const std::ベクトル&lt;PrivilegeGroupInfo&gt;&*)

        権限グループの情報を取得します。各エントリは、次のメンバーを持つ `PrivilegeGroupInfo` です。

        - **Name** (*const std::string&*)

            権限グループの名前です。

        - **Privileges** (*const std::ベクトル&lt;std::string&gt;&*)

            このグループに含まれる権限名の一覧です。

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

milvus::ListPrivilegeGroupsRequest request;
milvus::ListPrivilegeGroupsResponse response;
status = client->ListPrivilegeGroups(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
