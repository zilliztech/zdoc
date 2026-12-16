---
title: "CloudListImportJobsRequest | C++"
slug: /cpp/cpp/Milvus-CloudListImportJobsRequest
sidebar_label: "CloudListImportJobsRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud only. `CloudListImportJobsRequest` is a request object for listing import jobs on a Zilliz Cloud instance. It inherits from `BaseListImportJobsRequest<CloudListImportJobsRequest>` and carries the cluster, project, region, and pagination settings needed to build the request. | C++"
type: origin
token: shared-Milvus-CloudListImportJobsRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudListImportJobsRequest

Zilliz Cloud only. `CloudListImportJobsRequest` is a request object for listing import jobs on a Zilliz Cloud instance. It inherits from `BaseListImportJobsRequest<CloudListImportJobsRequest>` and carries the cluster, project, region, and pagination settings needed to build the request.

## Constructor\{#constructor}

```cpp
CloudListImportJobsRequest() = default;
```

Creates a request with empty cluster, project, and region identifiers and zero-valued pagination settings.

## Methods\{#methods}

| Method | Return type | Description |
|---|---|---|
| `ClusterId()` | `const std::string&` | Returns the cluster ID. |
| `SetClusterId(const std::string& cluster_id)` | `void` | Sets the cluster ID. |
| `WithClusterId(const std::string& cluster_id)` | `CloudListImportJobsRequest&` | Sets the cluster ID and returns the request for method chaining. |
| `ProjectId()` | `const std::string&` | Returns the project ID used for project database deployments. |
| `SetProjectId(const std::string& project_id)` | `void` | Sets the project ID used for project database deployments. |
| `WithProjectId(const std::string& project_id)` | `CloudListImportJobsRequest&` | Sets the project ID used for project database deployments and returns the request for method chaining. |
| `RegionId()` | `const std::string&` | Returns the region ID used for project database deployments. |
| `SetRegionId(const std::string& region_id)` | `void` | Sets the region ID used for project database deployments. |
| `WithRegionId(const std::string& region_id)` | `CloudListImportJobsRequest&` | Sets the region ID used for project database deployments and returns the request for method chaining. |
| `PageSize()` | `int64_t` | Returns the page size. |
| `SetPageSize(int64_t page_size)` | `void` | Sets the page size. |
| `WithPageSize(int64_t page_size)` | `CloudListImportJobsRequest&` | Sets the page size and returns the request for method chaining. |
| `CurrentPage()` | `int64_t` | Returns the current page number. |
| `SetCurrentPage(int64_t current_page)` | `void` | Sets the current page number. |
| `WithCurrentPage(int64_t current_page)` | `CloudListImportJobsRequest&` | Sets the current page number and returns the request for method chaining. |
| `ToJson()` | `nlohmann::json` | Serializes the request into the REST import-job payload. |

## Example\{#example}

```cpp
#include "milvus/request/import/CloudListImportJobsRequest.h"

milvus::CloudListImportJobsRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithPageSize(20)
       .WithCurrentPage(1);

nlohmann::json payload = request.ToJson();
```
