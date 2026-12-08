---
title: "CurrentUsedDatabase() | C++"
slug: /cpp/cpp/Client-CurrentUsedDatabase
sidebar_label: "CurrentUsedDatabase()"
beta: false
added_since: v2.6.x
last_modified: FALSE
deprecate_since: false
notebook: false
description: "This operation returns the currently used database name. This API is useful in multi-database scenarios. | C++"
type: docx
token: ZmS3drufioCOIBxq3PSc26O7nie
sidebar_position: 5
keywords: 
  - vector databases comparison
  - Faiss
  - Video search
  - AI Hallucination
  - zilliz
  - zilliz cloud
  - cloud
  - CurrentUsedDatabase()
  - cppv30
displayed_sidebar: cppSidebar

---

# CurrentUsedDatabase()

This operation returns the currently used database name. This API is useful in multi-database scenarios.

```cpp
Status CurrentUsedDatabase(std::string& db_name)
```

**PARAMETERS:**

- **db_name** (*std::string&*)

    Sets a variable that holds the name of the currently used database.

## Request Syntax\{#request-syntax}

```cpp
std::string db_name;
auto status = client->CurrentUsedDatabase(db_name);
```

**REQUEST METHODS:**

Not applicable; this operation has no request object.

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

std::string current_db_name;
client->CurrentUsedDatabase(current_db_name);
std::cout << "Current in-used database: " << current_db_name << std::endl;
```
