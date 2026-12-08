---
title: "Delete() | C++"
slug: /cpp/cpp/Vector-Delete
sidebar_label: "Delete()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作通过过滤表达式或 ID 数组删除 Entity。 | C++"
type: docx
token: B9XjdA1Cgo0oBRxglOlcrlPan9e
sidebar_position: 1
keywords: 
  - 多模态向量 Database 检索
  - 检索增强生成
  - 大语言模型
  - 向量化
  - zilliz
  - zilliz cloud
  - cloud
  - Delete()
  - cppv30
displayed_sidebar: cppSidebar

---

# Delete()

此操作通过过滤表达式或 ID 数组删除 Entity。

```cpp
Status Delete(const DeleteRequest& request, DeleteResponse& response)
```

## 请求语法\{#request-syntax}

```cpp
auto request = DeleteRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithPartitionName(partition_name)
    .WithFilter(filter)
    .WithFilterTemplates(value)
    .WithIDs(id_array);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则应用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。如果为空，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithPartitionName(const std::string& partition_name)`

    设置各个 Partition 的名称。如果为空，则应用默认 Partition。

- `SetPartitionName(const std::string& partition_name)`

    设置 Partition 名称。如果 Partition 名称为空，则使用默认 Partition。

- `WithFilter(const std::string& filter)`

    设置过滤表达式。

- `SetFilter(const std::string& filter)`

    设置过滤表达式。

- `AddFilterTemplate(std::string key, nlohmann::json&& filter_template)`

    添加过滤器模板。仅当设置了 `WithFilter()` 时才会生效。有关[过滤表达式模板](https://milvus.io/docs/filtering-templating.md)的更多信息，请阅读此页。

- `WithFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤器模板。仅当设置了 `WithFilter()` 时才会生效。有关[过滤表达式模板](https://milvus.io/docs/filtering-templating.md)的更多信息，请阅读此页。

- `SetFilterTemplates(std::unordered_map<std::string, nlohmann::json>&& filter_templates)`

    设置过滤器模板。仅当过滤器不为空时才会生效。

- `WithIDs(std::vector<int64_t>&& id_array)`

    设置一组整数主键。仅当 `WithFilter()` 为空时才会生效。

- `SetIDs(std::vector<int64_t>&& id_array)`

    设置要删除的整数主键。仅当过滤器为空时才会生效。

- `WithIDs(std::vector<std::string>&& id_array)`

    设置一组字符串主键。仅当 `WithFilter()` 为空时才会生效。

- `SetIDs(std::vector<std::string>&& id_array)`

    设置要删除的字符串主键。仅当过滤器为空时才会生效。

- `SetSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全的强制执行。

- `WithSkipRLS(bool skip_rls)`

    设置是否为此请求绕过行级安全的强制执行。

- `SetRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

- `WithRLSPrincipal(const std::string& principal)`

    设置此请求的应用级行级安全主体。

**返回：**

*[Status](./Client-Status)* 以及 *DeleteResponse*

检查 `status.IsOk()` 以确认操作成功。

### DmlResults\{#dmlresults}

此类承载数据变更操作（插入、upsert 或删除）的结果。可通过 `InsertResponse`、`UpsertResponse` 或 `DeleteResponse` 上的 `Results()` 访问。

```cpp
const DmlResults& results = response.Results();
```

**方法：**

- `const IDArray& IdArray() const`

    已插入、upsert 或删除的 Entity 的 ID。对于自动 ID 的 Collection，服务器会在插入后填充此值。有关如何读取整数或字符串 ID，请参见 IDArray。

- `uint64_t Timestamp() const`

    服务器端操作时间戳。可在后续搜索或查询调用中作为 `guarantee_timestamp` 传入，以确保读己之写一致性。

- `uint64_t InsertCount() const`

    已插入的行数。对于 `InsertResponse` 和 `UpsertResponse` 会填充此值。

- `uint64_t DeleteCount() const`

    已删除的行数。对于 `DeleteResponse` 和 `UpsertResponse` 会填充此值。

- `uint64_t UpsertCount() const`

    已 upsert 的行数（作为新行插入或替换现有行）。对于 `UpsertResponse` 会填充此值。

- `int64_t Cost() const`

    返回服务器报告的操作成本，以 VCU 为单位；不可用时为 -1。

**错误处理：**

- **[Status](./Client-Status)**

    失败通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

milvus::DeleteResponse resp_delete;
status = client->Delete(milvus::DeleteRequest()
                            .WithCollectionName(collection_name)
                            .WithPartitionName(partition_name)
                            .WithFilter(field_id + "== 5"),
                        resp_delete);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
