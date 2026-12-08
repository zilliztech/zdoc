---
title: "DescribeUser() | C++"
slug: /cpp/cpp/Authentication-DescribeUser
sidebar_label: "DescribeUser()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作提供指定用户的详细信息，包括授予该用户的角色。 | C++"
type: docx
token: WqOudbitToLoSRx9faGctun6nlf
sidebar_position: 7
keywords: 
  - 余弦距离
  - 什么是向量 Database
  - 向量数据库
  - 多模态向量 Database 检索
  - Zilliz
  - Zilliz Cloud
  - 云
  - DescribeUser()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeUser()

此操作提供指定用户的详细信息，包括授予该用户的角色。

```cpp
Status DescribeUser(const DescribeUserRequest& request, DescribeUserResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DescribeUserRequest()
    .WithUserName(name);
```

**请求方法：**

- `WithUserName(const std::string& name)`

    设置要描述的用户名称。

- `SetUserName(const std::string& name)`

    设置用户的名称。

**返回值：**

*[Status](./Client-Status)*

返回一个状态，用于指示操作是否成功。

- **response** (*DescribeUserResponse*)

    - **Desc** (*const UserDesc&*)

        获取用户描述。以下成员属于 `UserDesc`。

        - **Name** (*const std::string&*)

            用户名。

        - **Description** (*const std::string&*)

            获取用户描述。

        - **Roles** (*const std::vector&lt;std::string&gt;&*)

            分配给该用户的角色名称列表。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

以下示例演示如何使用 DescribeUser() 获取用户的详细信息。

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
