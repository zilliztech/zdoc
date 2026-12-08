---
title: "Session() | C++"
slug: /cpp/cpp/Client-Session
sidebar_label: "Session()"
beta: false
added_since: v3.0.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "Create a cluster-scoped session exposing DQL interfaces only. | C++"
type: docx
token: VTkhdUYKvoYBPRx7EDiczhJhnhe
sidebar_position: 15
keywords: 
  - rag llm architecture
  - private llms
  - nn search
  - llm eval
  - zilliz
  - zilliz cloud
  - cloud
  - Session()
  - cppv30
displayed_sidebar: cppSidebar

---

import Admonition from '@theme/Admonition';

# Session()

This operation creates a cluster-scoped session exposing DQL interfaces only, bound to a specific on-demand cluster.

<Admonition type="info" icon="📘" title="Notes">

This operation applies to Zilliz Cloud only.

</Admonition>

```cpp
Status Session(const std::string& cluster_id, MilvusClientV2SessionPtr& session)
```

**PARAMETERS:**

- **cluster_id** (*const std::string&*)

    **[REQUIRED]**

    The identifier of the target cluster.

- **session** (*MilvusClientV2SessionPtr&*)

    Sets a variable that holds the returned cluster-scoped client view. See [MilvusClientV2Session](./Client-MilvusClientV2Session).

## Request Syntax\{#request-syntax}

```cpp
milvus::MilvusClientV2SessionPtr session;
auto status = client->Session("cluster-a", session);
```

**RETURNS:**

*[Status](./Client-Status)*

Check `status.IsOk()` to confirm success. On success, the `session` out-parameter holds a cluster-scoped view of the client exposing only DQL interfaces, and all operations performed through it are automatically routed to the target cluster.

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
    return;
}

milvus::MilvusClientV2SessionPtr session;
status = client->Session("cluster-a", session);
if (!status.IsOk()) {
    return;
}

milvus::SearchRequest request;
request.WithCollectionName("demo").WithLimit(3);
request.AddFloatVector(std::vector<float>{0.1f, 0.2f, 0.3f, 0.4f});
milvus::SearchResponse response;
session->Search(request, response);
```
