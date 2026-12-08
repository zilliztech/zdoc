---
title: "AddFileResource() | C++"
slug: /cpp/cpp/FileResources-AddFileResource
sidebar_label: "AddFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation registers a file resource with Milvus. Use it when server-side features need a named file resource. | C++"
type: docx
token: QAmzdvwmEoZP55xwBQicVB0cnwh
sidebar_position: 1
keywords: 
  - DiskANN
  - Sparse vector
  - Vector Dimension
  - ANN Search
  - zilliz
  - zilliz cloud
  - cloud
  - AddFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# AddFileResource()

This operation registers a file resource with Milvus. Use it when server-side features need a named file resource.

```cpp
Status AddFileResource(const AddFileResourceRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::AddFileResourceRequest()
    .WithName("embedding_model")
    .WithPath("/models/embedding.bin");
```

**REQUEST METHODS:**

- `WithName(const std::string& name)`

    Sets the resource name.

- `SetName(const std::string& name)`

    Set the resource name.

- `WithPath(const std::string& path)`

    Sets the file path for the resource.

- `SetPath(const std::string& path)`

    Set the file path for the resource.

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

auto request = milvus::AddFileResourceRequest()
    .WithName("embedding_model")
    .WithPath("/models/embedding.bin");
status = client->AddFileResource(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

