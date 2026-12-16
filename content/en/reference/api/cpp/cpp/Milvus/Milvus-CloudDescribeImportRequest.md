---
title: "CloudDescribeImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudDescribeImportRequest
sidebar_label: "CloudDescribeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudDescribeImportRequest` is a Zilliz Cloud-only request object for describing, committing, or aborting an import job. It carries the cluster, project, region, and job identifiers used to identify the operation. | C++"
type: origin
token: shared-Milvus-CloudDescribeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudDescribeImportRequest

`CloudDescribeImportRequest` is a Zilliz Cloud-only request object for describing, committing, or aborting an import job. It carries the cluster, project, region, and job identifiers used to identify the operation.

## Constructor\{#constructor}

### `CloudDescribeImportRequest()`\{#clouddescribeimportrequest}

Creates an empty request. Set the identifiers with the `Set*` or `With*` methods before serializing the request.

## Methods\{#methods}

| Method | Returns | Description |
| --- | --- | --- |
| `const std::string& ClusterId() const` | `const std::string&` | Returns the cluster ID. |
| `void SetClusterId(const std::string& cluster_id)` | `void` | Sets the cluster ID. |
| `CloudDescribeImportRequest& WithClusterId(const std::string& cluster_id)` | `CloudDescribeImportRequest&` | Sets the cluster ID and returns the request for chaining. |
| `const std::string& ProjectId() const` | `const std::string&` | Returns the project ID used for project database deployments. |
| `void SetProjectId(const std::string& project_id)` | `void` | Sets the project ID used for project database deployments. |
| `CloudDescribeImportRequest& WithProjectId(const std::string& project_id)` | `CloudDescribeImportRequest&` | Sets the project ID used for project database deployments and returns the request for chaining. |
| `const std::string& RegionId() const` | `const std::string&` | Returns the region ID used for project database deployments. |
| `void SetRegionId(const std::string& region_id)` | `void` | Sets the region ID used for project database deployments. |
| `CloudDescribeImportRequest& WithRegionId(const std::string& region_id)` | `CloudDescribeImportRequest&` | Sets the region ID used for project database deployments and returns the request for chaining. |
| `const std::string& JobId() const` | `const std::string&` | Returns the import job ID. |
| `void SetJobId(const std::string& job_id)` | `void` | Sets the import job ID. |
| `CloudDescribeImportRequest& WithJobId(const std::string& job_id)` | `CloudDescribeImportRequest&` | Sets the import job ID and returns the request for chaining. |
| `nlohmann::json ToJson() const override` | `nlohmann::json` | Serializes the request into the REST import job payload. |

## Example\{#example}

```cpp
milvus::CloudDescribeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithProjectId("YOUR_PROJECT_ID")
       .WithRegionId("YOUR_REGION_ID")
       .WithJobId("YOUR_IMPORT_JOB_ID");

auto payload = request.ToJson();
```

## See also\{#see-also}

- [CreateImportJobs](./DataImport-CreateImportJobs)
- [CommitImport](./DataImport-CommitImport)
- [AbortImport](./DataImport-AbortImport)
- [ListImportJobs](./DataImport-ListImportJobs)
- [GetImportJobProgress](./DataImport-GetImportJobProgress)
