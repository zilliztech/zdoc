---
title: "CloudImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudImportRequest
sidebar_label: "CloudImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudImportRequest` is a Zilliz Cloud-only request object for importing data from a storage bucket into a Zilliz Cloud instance. It inherits from `BaseImportRequest<CloudImportRequest>` and provides chainable `With...()` methods for configuring the request. | C++"
type: origin
token: shared-Milvus-CloudImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudImportRequest

`CloudImportRequest` is a Zilliz Cloud-only request object for importing data from a storage bucket into a Zilliz Cloud instance. It inherits from `BaseImportRequest<CloudImportRequest>` and provides chainable `With...()` methods for configuring the request.

Use `CloudImportRequest` with [CreateImportJobs](./DataImport-CreateImportJobs) to submit an import job. Use [GetImportJobProgress](./DataImport-GetImportJobProgress) or [ListImportJobs](./DataImport-ListImportJobs) to check the status of submitted jobs.

## Constructor\{#constructor}

### CloudImportRequest()\{#cloudimportrequest}

```cpp
CloudImportRequest() = default;
```

Creates an empty cloud import request.

## Cluster and project settings\{#cluster-and-project-settings}

### ClusterId\{#clusterid}

```cpp
const std::string& ClusterId() const;
void SetClusterId(const std::string& cluster_id);
CloudImportRequest& WithClusterId(const std::string& cluster_id);
```

Returns or sets the cluster ID. `WithClusterId()` sets the value and returns the request so that additional settings can be chained.

### ProjectId\{#projectid}

```cpp
const std::string& ProjectId() const;
void SetProjectId(const std::string& project_id);
CloudImportRequest& WithProjectId(const std::string& project_id);
```

Returns or sets the project ID used for project database deployments. `WithProjectId()` sets the value and returns the request for chaining.

### RegionId\{#regionid}

```cpp
const std::string& RegionId() const;
void SetRegionId(const std::string& region_id);
CloudImportRequest& WithRegionId(const std::string& region_id);
```

Returns or sets the region ID used for project database deployments. `WithRegionId()` sets the value and returns the request for chaining.

## Object storage\{#object-storage}

### ObjectUrls\{#objecturls}

```cpp
const std::vector<std::vector<std::string>>& ObjectUrls() const;
void SetObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
CloudImportRequest& WithObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
```

Returns or sets the object URLs to import. `WithObjectUrls()` sets the value and returns the request for chaining.

### ObjectUrl\{#objecturl}

```cpp
[[deprecated("Use ObjectUrls() instead")]] const std::string& ObjectUrl() const;
[[deprecated("Use SetObjectUrls() instead")]] void SetObjectUrl(const std::string& object_url);
[[deprecated("Use WithObjectUrls() instead")]] CloudImportRequest& WithObjectUrl(const std::string& object_url);
```

Provides the deprecated single-object URL accessors. Use the corresponding `ObjectUrls` methods instead.

### AccessKey\{#accesskey}

```cpp
const std::string& AccessKey() const;
void SetAccessKey(const std::string& access_key);
CloudImportRequest& WithAccessKey(const std::string& access_key);
```

Returns or sets the access key for the storage bucket. `WithAccessKey()` sets the value and returns the request for chaining.

### SecretKey\{#secretkey}

```cpp
const std::string& SecretKey() const;
void SetSecretKey(const std::string& secret_key);
CloudImportRequest& WithSecretKey(const std::string& secret_key);
```

Returns or sets the secret key for the storage bucket. `WithSecretKey()` sets the value and returns the request for chaining.

### Token\{#token}

```cpp
const std::string& Token() const;
void SetToken(const std::string& token);
CloudImportRequest& WithToken(const std::string& token);
```

Returns or sets the token used for short-term credentials. `WithToken()` sets the value and returns the request for chaining.

## Serialization\{#serialization}

### ToJson\{#tojson}

```cpp
nlohmann::json ToJson() const override;
```

Serializes the request into the REST import job payload.
