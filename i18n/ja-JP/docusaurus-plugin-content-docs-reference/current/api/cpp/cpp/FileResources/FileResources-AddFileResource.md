---
title: "AddFileResource() | C++"
slug: /cpp/cpp/FileResources-AddFileResource
sidebar_label: "AddFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ファイルリソースを Milvus に登録します。サーバー側の機能で名前付きファイルリソースが必要な場合に使用します。 | C++"
type: docx
token: QAmzdvwmEoZP55xwBQicVB0cnwh
sidebar_position: 1
keywords: 
  - DiskANN
  - スパースベクトル
  - ベクトル次元
  - ANN 検索
  - zilliz
  - zilliz cloud
  - cloud
  - AddFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddFileResource()

この操作は、ファイルリソースを Milvus に登録します。サーバーサイドの機能で名前付きファイルリソースが必要となる場合に使用します。

```cpp
Status AddFileResource(const AddFileResourceRequest& request)
```

## リクエスト構文\{#request-syntax}

```cpp
auto request = milvus::AddFileResourceRequest()
    .WithName("embedding_model")
    .WithPath("/models/embedding.bin");
```

**リクエストメソッド:**

- `WithName(const std::string& name)`

    リソース名を設定します。

- `SetName(const std::string& name)`

    リソース名を設定します。

- `WithPath(const std::string& path)`

    リソースのファイルパスを設定します。

- `SetPath(const std::string& path)`

    リソースのファイルパスを設定します。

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

auto request = milvus::AddFileResourceRequest()
    .WithName("embedding_model")
    .WithPath("/models/embedding.bin");
status = client->AddFileResource(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
