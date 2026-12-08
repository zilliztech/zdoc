---
title: "GetSDKVersion() | C++"
slug: /cpp/cpp/Client-GetSDKVersion
sidebar_label: "GetSDKVersion()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns the SDK version. | C++"
type: docx
token: ZPS0ddywzo9DObxXS9Rc7yornDc
sidebar_position: 7
keywords: 
  - k nearest neighbor algorithm
  - ANNS
  - Vector search
  - knn algorithm
  - zilliz
  - zilliz cloud
  - cloud
  - GetSDKVersion()
  - cppv30
displayed_sidebar: cppSidebar

---

# GetSDKVersion()

This operation returns the SDK version.

```cpp
Status GetSDKVersion(std::string& version)
```

**PARAMETERS:**

- **version** (*std::string&*)

    Sets a variable that holds the returned SDK version number.

## Request Syntax\{#request-syntax}

```cpp
auto status = client->GetSDKVersion(version);
```

**REQUEST METHODS:**

Not applicable; this operation writes the version to a `std::string` output argument and has no request object.

**RETURNS:**

*[Status](./Client-Status)*

Check `status.IsOk()` to confirm success.

**ERROR HANDLING:**

- **[Status](./Client-Status)**

    Failures are reported through the returned [Status](./Client-Status). The SDK converts internal exceptions into a non-OK [Status](./Client-Status); public API calls do not throw. Inspect `status.IsOk()` and `status.Message()` for failure details. See [Status](./Client-Status).

## Example\{#example}

```cpp
#include "milvus/MilvusClientV2.h"
auto client = milvus::MilvusClientV2::Create();

milvus::ConnectParam connect_param{"YOUR_CLUSTER_ENDPOINT", "YOUR_CLUSTER_TOKEN"};
auto status = client->Connect(connect_param);
if (!status.IsOk()) {
    std::cout << status.Message() << std::endl;
}

// print the SDK version
std::string version;
client->GetSDKVersion(version);
std::cout << "The CPP SDK version is: " << version << std::endl;
```
