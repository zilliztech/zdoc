---
title: "ListFileResources() | C++"
slug: /cpp/cpp/FileResources-ListFileResources
sidebar_label: "ListFileResources()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、登録済みのファイルリソースを一覧表示します。サーバー側の機能で利用できるリソース名とパスを確認するために使用します。 | C++"
type: docx
token: LHdcdoz6OoQajtx3SMMcGLjcnFh
sidebar_position: 2
keywords: 
  - milvus データベース
  - milvus lite
  - milvus benchmark
  - managed milvus
  - zilliz
  - zilliz cloud
  - cloud
  - ListFileResources()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListFileResources()

この操作は、登録済みのファイルリソースを一覧表示します。サーバー側の機能で利用できるリソース名とパスを確認するために使用します。

```cpp
Status ListFileResources(const ListFileResourcesRequest& request, ListFileResourcesResponse& response)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::ListFileResourcesRequest();
```

**リクエストメソッド:**

このリクエストにはビルダーメソッドはありません。

**戻り値:**

*[Status](./Client-Status)*

操作が成功したかどうかを示す [Status](./Client-Status) を返します。登録済みのファイルリソースの一覧は、レスポンスオブジェクトに格納されます。

- **response** (*ListFileResourcesResponse*)

    - **Resources** (*const std::ベクトル&lt;FileResourceInfo&gt;&*)

        ファイルリソースを取得します。各エントリは、以下のメンバーを持つ `FileResourceInfo` です。

        - **Name** (*const std::string&*)

            リソースの名前です。

        - **Path** (*const std::string&*)

            リソースのファイルパスです。

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を非 OK の [Status](./Client-Status) に変換します。パブリック API 呼び出しは例外をスローしません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::ListFileResourcesRequest();
milvus::ListFileResourcesResponse response;
status = client->ListFileResources(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
