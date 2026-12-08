---
title: "UnpinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-UnpinSnapshotData
sidebar_label: "UnpinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "此操作会取消固定快照数据。当已固定的数据在 TTL 到期前不再需要时，可使用该操作。 | C++"
type: docx
token: TfBadHlwqoakz4xzFOEchPpVnVd
sidebar_position: 9
keywords: 
  - AI 智能体
  - 语义搜索
  - 异常检测
  - sentence transformers
  - zilliz
  - zilliz cloud
  - 云
  - UnpinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# UnpinSnapshotData()

此操作会取消固定快照数据。当已固定的数据在 TTL 到期前不再需要时，可使用该操作。

```cpp
Status UnpinSnapshotData(const UnpinSnapshotDataRequest& request)
```

## 请求语法\{#request-syntax}

```cpp
auto request = milvus::UnpinSnapshotDataRequest()
    .WithPinID(pin_id);
```

**请求方法：**

- `WithPinID(int64_t pin_id)`

    设置要取消固定其数据的 pin 的 ID。

- `SetPinID(int64_t pin_id)`

    设置 pin 标识符。

**返回：**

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

auto request = milvus::UnpinSnapshotDataRequest()
    .WithPinID(pin_id);
status = client->UnpinSnapshotData(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```
