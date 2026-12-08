---
title: "DescribeIndex() | C++"
slug: /cpp/cpp/Management-DescribeIndex
sidebar_label: "DescribeIndex()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作可获取 Collection 上索引的说明，包括其参数。 | C++"
type: docx
token: WjEJdkVfTo20gWx0dWpcRy4Nnzh
sidebar_position: 4
keywords: 
  - 向量 Database 如何工作
  - 向量 Database 对比
  - OpenAI 向量 Database
  - 自然语言处理 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - DescribeIndex()
  - cppv30
displayed_sidebar: cppSidebar

---

# DescribeIndex()

此操作可获取 Collection 上索引的说明，包括其参数。

```cpp
Status DescribeIndex(const DescribeIndexRequest& request, DescribeIndexResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithFieldName(field_name)
    .WithIndexName(index_name)
    .WithTimestamp(ts);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果将此参数留空，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果此值为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `WithFieldName(const std::string& field_name)`

    设置索引所属字段的名称。

- `SetFieldName(const std::string& field_name)`

    设置字段名称。

- `WithIndexName(const std::string& index_name)`

    设置索引的名称。如果同时指定 field_name 和 index_name，则以索引名称为准。

- `SetIndexName(const std::string& index_name)`

    设置索引名称。注意：如果同时指定 field_name 和 index_name，将优先使用索引名称。

- `WithTimestamp(int64_t ts)`

    设置时间戳，以便仅检查在此时间戳之前生成的 Segment。如果该值为零，则检查所有 Segment。

- `SetTimestamp(int64_t ts)`

    设置时间戳，以便仅检查在此时间戳之前生成的 Segment。如果该值为零，则检查所有 Segment。

**返回：**

*[Status](./Client-Status)*

返回一个 [Status](./Client-Status)，指示操作是否成功。索引说明包含在作为 response 参数传入的 DescribeIndexResponse 对象中，其中 Descs() 会公开 [IndexDesc](./Management-IndexDesc) 条目的列表。

- **response** (*DescribeIndexResponse*)

    - **Descs** (*const std::vector&lt;IndexDesc&gt;&*)

        获取索引说明。每个条目都是一个 `IndexDesc`，其成员记录在各自的页面上。
        请参见 [IndexDesc](./Management-IndexDesc)。
**ERROR HANDLING:**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。

## 示例\{#example}

在已连接的 MilvusClientV2 上调用 DescribeIndex()，以获取基于某个字段构建的索引的说明。

```cpp
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DescribeIndexResponse response;
auto request = milvus::DescribeIndexRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithIndexName(index_name);
status = client->DescribeIndex(request, response);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
for (const auto& index_desc : response.Descs()) {
    std::cout << "IndexName: " << index_desc.IndexName() << std::endl;
    std::cout << "FieldName: " << index_desc.FieldName() << std::endl;
}
```
