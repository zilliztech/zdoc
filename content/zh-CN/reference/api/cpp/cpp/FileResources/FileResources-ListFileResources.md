---
title: "ListFileResources() | C++"
slug: /cpp/cpp/FileResources-ListFileResources
sidebar_label: "ListFileResources()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会列出已注册的文件资源。您可以通过此操作发现服务端功能可用的资源名称和路径。 | C++"
type: docx
token: LHdcdoz6OoQajtx3SMMcGLjcnFh
sidebar_position: 2
keywords: 
  - Milvus Database
  - Milvus Lite
  - Milvus 基准测试
  - 托管 Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - ListFileResources()
  - cppv30
displayed_sidebar: cppSidebar

---

# ListFileResources()

此操作用于列出已注册的文件资源。您可以通过该操作获取可供服务端功能使用的资源名称和路径。

```cpp
Status ListFileResources(const ListFileResourcesRequest& request, ListFileResourcesResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::ListFileResourcesRequest();
```

**请求方法：**

此请求没有构建器方法。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。已注册的文件资源列表包含在响应对象中。

- **response** (*ListFileResourcesResponse*)

    - **Resources** (*const std::vector&lt;FileResourceInfo&gt;&*)

        获取文件资源。每个条目都是一个 `FileResourceInfo`，包含以下成员。

        - **Name** (*const std::string&*)

            资源的名称。

        - **Path** (*const std::string&*)

            资源的文件路径。

**错误处理：**

- **[Status](./Client-Status)**

    失败情况通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()`，以了解失败详情。

## 示例\{#example}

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
