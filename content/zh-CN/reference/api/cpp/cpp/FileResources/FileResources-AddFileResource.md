---
title: "AddFileResource() | C++"
slug: /cpp/cpp/FileResources-AddFileResource
sidebar_label: "AddFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作用于向 Milvus 注册文件资源。当服务端功能需要使用具名文件资源时，请使用此操作。 | C++"
type: docx
token: QAmzdvwmEoZP55xwBQicVB0cnwh
sidebar_position: 1
keywords: 
  - DiskANN
  - 稀疏向量
  - 向量维度
  - ANN 搜索
  - zilliz
  - zilliz cloud
  - cloud
  - AddFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddFileResource()

此操作用于向 Milvus 注册文件资源。当服务端功能需要使用具名文件资源时，请调用此操作。

```cpp
Status AddFileResource(const AddFileResourceRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::AddFileResourceRequest()
    .WithName("embedding_model")
    .WithPath("/models/embedding.bin");
```

**请求方法：**

- `WithName(const std::string& name)`

    设置资源名称。

- `SetName(const std::string& name)`

    设置资源名称。

- `WithPath(const std::string& path)`

    设置资源的文件路径。

- `SetPath(const std::string& path)`

    设置资源的文件路径。

**返回值：**

*[Status](./Client-Status)*

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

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
