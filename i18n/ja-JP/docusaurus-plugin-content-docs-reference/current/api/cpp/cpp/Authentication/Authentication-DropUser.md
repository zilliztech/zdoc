---
title: "DropUser() | C++"
slug: /cpp/cpp/Authentication-DropUser
sidebar_label: "DropUser()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作はユーザーを削除します。 | C++"
type: docx
token: FtGndkY80oH1PNx04hvclmVCnDg
sidebar_position: 10
keywords: 
  - スパースベクトル
  - ベクトル次元
  - ANN検索
  - ベクトル埋め込みとは
  - zilliz
  - zilliz cloud
  - cloud
  - DropUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# DropUser()

この操作はユーザーを削除します。

```cpp
Status DropUser(const DropUserRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DropUserRequest()
    .WithUserName(name);
```

**リクエストメソッド:**

- `WithUserName(const std::string& name)`

    ユーザー名を設定します。

- `SetUserName(const std::string& name)`

    ユーザー名を設定します。

**戻り値:**

*[Status](./Client-Status)*

`status.IsOk()` を確認して、成功したかどうかを判断します。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。詳細は、[Status](./Client-Status) を参照してください。

## 例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->DropUser(
    milvus::DropUserRequest()
        .WithUserName(user_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
