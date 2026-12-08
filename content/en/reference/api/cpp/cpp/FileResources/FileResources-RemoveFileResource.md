---
title: "RemoveFileResource() | C++"
slug: /cpp/cpp/FileResources-RemoveFileResource
sidebar_label: "RemoveFileResource()"
beta: false
added_since: v3.0.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation removes a registered file resource. Use it to clean up resources that are no longer referenced. | C++"
type: docx
token: Gs0EdiKeEoU5Exxxnb8ckz74nId
sidebar_position: 3
keywords: 
  - what is a vector database
  - vectordb
  - multimodal vector database retrieval
  - Retrieval Augmented Generation
  - zilliz
  - zilliz cloud
  - cloud
  - RemoveFileResource()
  - cppv30
displayed_sidebar: cppSidebar

---

# RemoveFileResource()

This operation removes a registered file resource. Use it to clean up resources that are no longer referenced.

```cpp
Status RemoveFileResource(const RemoveFileResourceRequest& request)
```

## Request Syntax\{#request-syntax}

```cpp
auto request = milvus::RemoveFileResourceRequest()
    .WithName("embedding_model");
```

**REQUEST METHODS:**

- `WithName(const std::string& name)`

    Sets the resource name to remove.

- `SetName(const std::string& name)`

    Set the resource name to remove.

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

auto request = milvus::RemoveFileResourceRequest()
    .WithName("embedding_model");
status = client->RemoveFileResource(request);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}
```

