---
title: "DescribeUser() | C++"
slug: /cpp/cpp/Authentication-DescribeUser
sidebar_label: "DescribeUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "この操作では、指定したユーザーの詳細（付与されているロールを含む）を取得します。 | C++"
type: docx
token: WqOudbitToLoSRx9faGctun6nlf
sidebar_position: 7
keywords: 
  - コサイン距離
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - zilliz
  - zilliz cloud
  - cloud
  - DescribeUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeUser()

この操作では、指定したユーザーの詳細（付与されているロールを含む）を取得します。

```cpp
Status DescribeUser(const DescribeUserRequest& request, DescribeUserResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = DescribeUserRequest()
    .WithUserName(name);
```

**リクエストメソッド:**

- `WithUserName(const std::string& name)`

    詳細を取得するユーザーの名前を設定します。

- `SetUserName(const std::string& name)`

    ユーザーの名前を設定します。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示すステータスを返します。

- **response** (*DescribeUserResponse*)

    - **Desc** (*const UserDesc&*)

        ユーザーの説明を取得します。`UserDesc` には次のメンバーが含まれます。

        - **Name** (*const std::string&*)

            ユーザー名です。

        - **Description** (*const std::string&*)

            ユーザーの説明を取得します。

        - **Roles** (*const std::ベクトル&lt;std::string&gt;&*)

            ユーザーに割り当てられたロール名の一覧です。

**エラーハンドリング:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` および `status.Message()` を確認してください。[Status](./Client-Status) を参照してください。

## 例\{#example}

次の例では、DescribeUser() を使用してユーザーの詳細を取得する方法を示します。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::DescribeUserRequest()
    .WithUserName(name);
milvus::DescribeUserResponse response;
status = client->DescribeUser(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
