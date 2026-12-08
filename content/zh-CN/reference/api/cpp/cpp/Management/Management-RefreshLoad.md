---
title: "RefreshLoad() | C++"
slug: /cpp/cpp/Management-RefreshLoad
sidebar_label: "RefreshLoad()"
beta: false
added_since: v2.6.3
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作可刷新 QueryNode 内存中已加载的 Collection。在大量数据写入或 Compaction 后，若需立即更新已加载的数据视图，请使用此操作。 | C++"
type: docx
token: YI1BdnZOMoPSOMxjVMEcrrCwnWh
sidebar_position: 21
keywords: 
  - 向量相似性搜索
  - 近似最近邻搜索
  - DiskANN
  - 稀疏向量
  - zilliz
  - zilliz cloud
  - cloud
  - RefreshLoad()
  - cppv30
displayed_sidebar: cppSidebar

---

# RefreshLoad()

此操作可刷新 QueryNode 内存中已加载的 Collection。在大量数据写入或 Compaction 后，若需立即更新已加载的数据视图，请使用此操作。

```cpp
Status RefreshLoad(const RefreshLoadRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = RefreshLoadRequest()
    .WithCollectionName(collection_name)
    .WithSync(sync)
    .WithTimeoutMs(timeout_ms);
```

**请求方法：**

- `WithCollectionName(const std::string& collection_name)`

    设置待刷新的 Collection 名称。

- `SetCollectionName(const std::string& collection_name)`

    设置 Collection 名称。

- `WithDatabaseName(const std::string& db_name)`

    设置目标 Database。若未指定，则使用默认 Database。

- `SetDatabaseName(const std::string& db_name)`

    设置目标 Database 名称。若为空，则使用默认 Database。

- `WithSync(bool sync)`

    控制调用是否阻塞直至刷新完成。默认值为 `true`。

- `SetSync(bool sync)`

    设置同步模式。默认值为 true。True：等待 Collection 刷新完成。False：立即返回。

- `WithTimeoutMs(int64_t timeout_ms)`

    设置同步刷新的超时时间（毫秒）。默认值为 `60000`。

- `SetTimeoutMs(int64_t timeout_ms)`

    设置超时时间（毫秒）。默认值为 60000 ms。仅在 Sync() 为 true 时生效。

**返回值：**

*[Status](./Client-Status)*

**错误处理：**

- **[Status](./Client-Status)**

    失败会通过返回的 [Status](./Client-Status) 报告；请检查 `status.Code()` 和 `status.Message()`，以获取有关无效的 Collection 名称、加载状态问题或超时失败的信息。请参见 [Status](./Client-Status)。

## 示例\{#example}

```cpp
#include <milvus/MilvusClientV2.h>
auto client = milvus::MilvusClientV2::Create();
milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

status = client->RefreshLoad(
    milvus::RefreshLoadRequest()
        .WithCollectionName("my_collection")
        .WithSync(true)
        .WithTimeoutMs(60000));
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
