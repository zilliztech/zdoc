---
title: "RemoveFileResource() | C++"
slug: /cpp/cpp/FileResources-RemoveFileResource
sidebar_label: "RemoveFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、登録済みのファイルリソースを削除します。参照されなくなったリソースのクリーンアップに使用します。 | C++"
type: docx
token: Gs0EdiKeEoU5Exxxnb8ckz74nId
sidebar_position: 3
keywords: 
  - ベクトルデータベースとは
  - vectordb
  - マルチモーダルベクトルデータベース検索
  - Retrieval Augmented Generation
  - zilliz
  - zilliz cloud
  - cloud
  - RemoveFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# RemoveFileResource()

この操作は、登録済みのファイルリソースを削除します。参照されなくなったリソースのクリーンアップに使用します。

```cpp
Status RemoveFileResource(const RemoveFileResourceRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::RemoveFileResourceRequest()
    .WithName("embedding_model");
```

**リクエストメソッド:**

- `WithName(const std::string& name)`

    削除するリソース名を設定します。

- `SetName(const std::string& name)`

    削除するリソース名を設定します。

**戻り値:**

*[Status](./Client-Status)*

**エラー処理:**

- **[Status](./Client-Status)**

    失敗は、返された [Status](./Client-Status) を通じて報告されます。SDK は内部例外を OK 以外の [Status](./Client-Status) に変換します。パブリック API 呼び出しでは例外はスローされません。失敗の詳細については、`status.IsOk()` と `status.Message()` を確認してください。

## 例\{#example}

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

auto request = milvus::RemoveFileResourceRequest()
    .WithName("embedding_model");
status = client->RemoveFileResource(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
