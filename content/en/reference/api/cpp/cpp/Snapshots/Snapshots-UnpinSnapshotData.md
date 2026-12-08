---
title: "UnpinSnapshotData() | C++"
slug: /cpp/cpp/Snapshots-UnpinSnapshotData
sidebar_label: "UnpinSnapshotData()"
beta: ON REQUEST
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "This operation unpins snapshot data. Use it when pinned data is no longer needed before its TTL expires. | C++"
type: docx
token: TfBadHlwqoakz4xzFOEchPpVnVd
sidebar_position: 9
keywords: 
  - AI Agent
  - semantic search
  - Anomaly Detection
  - sentence transformers
  - zilliz
  - zilliz cloud
  - cloud
  - UnpinSnapshotData()
  - cppv30
displayed_sidebar: cppSidebar

---

# UnpinSnapshotData()

This operation unpins snapshot data. Use it when pinned data is no longer needed before its TTL expires.

```cpp
Status UnpinSnapshotData(const UnpinSnapshotDataRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::UnpinSnapshotDataRequest()
    .WithPinID(pin_id);
```

**REQUEST METHODS:**

- `WithPinID(int64_t pin_id)`

    Sets the ID of the pin whose data should be unpinned.

- `SetPinID(int64_t pin_id)`

    Set the pin identifier.

**RETURNS:**

*[Status](./Client-Status)*

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details.

## Example\{#example}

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
