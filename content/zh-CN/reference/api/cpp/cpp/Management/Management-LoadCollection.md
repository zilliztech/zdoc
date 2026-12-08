---
title: "LoadCollection() | C++"
slug: /cpp/cpp/Management-LoadCollection
sidebar_label: "LoadCollection()"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作将 Collection 数据加载到查询节点的 CPU 和内存中。如果请求处于同步模式，此操作会检查 Collection 的加载进度，并等待 Collection 完全加载到查询节点。否则，它会立即返回。 | C++"
type: docx
token: TqIzdhIkFoR8KYxBXfscml0Ln8c
sidebar_position: 18
keywords: 
  - NLP 搜索
  - LLM 幻觉
  - 多模态搜索
  - 向量搜索算法
  - zilliz
  - Zilliz Cloud
  - 云端
  - LoadCollection()
  - cppv30
displayed_sidebar: cppSidebar

---

# LoadCollection()

此操作将 Collection 数据加载到查询节点的 CPU 和内存中。如果请求处于同步模式，此操作会检查 Collection 的加载进度，并等待 Collection 完全加载到查询节点。否则，它会立即返回。

```cpp
Status LoadCollection(const LoadCollectionRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = LoadCollectionRequest()
    .WithDatabaseName(db_name)
    .WithCollectionName(collection_name)
    .WithSync(sync)
    .WithReplicaNum(replica_num)
    .WithTimeoutMs(timeout_ms)
    .WithRefresh(refresh)
    .WithLoadFields(load_fields)
    .WithSkipDynamicField(skip_dynamic_field)
    .WithTargetResourceGroups(target_resource_groups)
    .WithLoadPriority(load_priority);
```

**请求方法：**

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若未指定，则使用默认 Database。

- `WithCollectionName(const std::string& collection_name)`

    设置目标 Collection 的名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithSync(bool sync)`

    设置同步模式。默认值为 **True**。

    - **True**：等待 Collection 完全加载。

    - **False**：无论 Collection 是否已完全加载，均立即返回。

- `SetSync(bool sync)`

    设置同步模式。默认值为 true。True：等待 Collection 完全加载。False：无论 Collection 是否已完全加载，均立即返回。

- `WithReplicaNum(int64_t replica_num)`

    设置副本数量。

- `SetReplicaNum(int64_t replica_num)`

    设置副本数量。

- `WithTimeoutMs(int64_t timeout_ms)`

    设置超时时间（单位：毫秒）。默认值为 60000 ms。此参数仅在同步模式下生效。

    如果将 `TimeoutMs` 设置为 0，此操作会重复调用 `GetLoadingProgress()` 检查加载状态，直到 Collection 完全加载到内存中。如果 `TimeoutMs` 大于 0，此操作会在指定时间段后跳出循环，并返回表示超时的状态。

- `SetTimeoutMs(int64_t timeout_ms)`

    设置超时时间（单位：毫秒）。默认值为 60000 ms。仅在 Sync() 为 true 时生效。如果 WaitFlushedMs 为零，LoadCollection() 会调用 GetLoadingProgress() 检查加载状态，直到 Collection 完全加载到内存中。如果 WaitFlushedMs 大于零，LoadCollection() 会在一定时间段后跳出循环，并返回表示进程已超时的状态。

- `WithRefresh(bool refresh)`

    设置刷新选项。默认值为 **False**。当批量导入接口生成了新 Segment 时，此参数生效。

    - **True**：加载由批量导入接口新生成的 Segment。

    - **False**：忽略由批量导入接口新生成的 Segment。

- `SetRefresh(bool refresh)`

    设置刷新选项。当 bulkimport 接口生成了新 Segment 时生效。True：加载由 bulkimport 接口新生成的 Segment。False：忽略由 bulkimport 接口新生成的 Segment。

- `WithLoadFields(const std::set<std::string>& load_fields)`

    设置需要加载的字段。

- `SetLoadFields(const std::set<std::string>& load_fields)`

    设置加载字段。

- `AddLoadField(const std::string& field_name)`

    添加需要加载的字段。

- `WithSkipDynamicField(bool skip_dynamic_field)`

    是否跳过加载动态字段。默认值为 **False**。

- `SetSkipDynamicField(bool skip_dynamic_field)`

    设置跳过动态字段选项。

- `WithTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    设置目标资源组。

- `SetTargetResourceGroups(const std::set<std::string>& target_resource_groups)`

    设置目标资源组。

- `WithLoadPriority(const std::string& load_priority)`

    设置 Collection 的加载优先级。设置 `"low"` 以选择低优先级；任何其他值（包括 `"high"`）均默认为高优先级。

- `SetLoadPriority(const std::string& load_priority)`

    设置加载优先级。Collection 的加载优先级。设置 "low" 以选择低优先级；任何其他值（包括 "high"）均默认为高优先级。

**返回值：**

*[Status](./Client-Status)*

请检查 `status.IsOk()` 以确认操作成功。

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告。SDK 会将内部异常转换为非 OK 的 [Status](./Client-Status)；公共 API 调用不会抛出异常。请检查 `status.IsOk()` 和 `status.Message()` 以获取失败详情。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->LoadCollection(
    milvus::LoadCollectionRequest()
        .WithCollectionName(collection_name)
);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
