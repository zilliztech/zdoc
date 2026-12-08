---
title: "RemoveFileResource() | C++"
slug: /cpp/cpp/FileResources-RemoveFileResource
sidebar_label: "RemoveFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会移除已注册的文件资源。可使用此操作清理不再被引用的资源。 | C++"
type: docx
token: Gs0EdiKeEoU5Exxxnb8ckz74nId
sidebar_position: 3
keywords: 
  - 什么是向量 Database
  - 向量 Database
  - 多模态向量 Database 检索
  - 检索增强生成
  - Zilliz
  - Zilliz Cloud
  - 云
  - RemoveFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# RemoveFileResource()

此操作会移除已注册的文件资源。可使用此操作清理不再被引用的资源。

```cpp
Status RemoveFileResource(const RemoveFileResourceRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::RemoveFileResourceRequest()
    .WithName("embedding_model");
```

**请求方法：**

- `WithName(const std::string& name)`

    设置要移除的资源名称。

- `SetName(const std::string& name)`

    设置要移除的资源名称。

**返回：**

*[Status](./Client-Status)*

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以了解失败详情。

## 示例\{#example}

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
