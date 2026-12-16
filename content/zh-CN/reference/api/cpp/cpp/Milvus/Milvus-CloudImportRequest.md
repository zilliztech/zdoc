---
title: "CloudImportRequest | C++"
slug: /cpp/cpp/Milvus-CloudImportRequest
sidebar_label: "CloudImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`CloudImportRequest` 是仅适用于 Zilliz Cloud 的请求对象，用于将数据从存储桶导入 Zilliz Cloud 实例。它继承自 `BaseImportRequest<CloudImportRequest>`，并提供可链式调用的 `With...()` 方法，用于配置该请求。 | C++"
type: origin
token: shared-Milvus-CloudImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# CloudImportRequest

`CloudImportRequest` 是仅适用于 Zilliz Cloud 的请求对象，用于将数据从存储桶导入 Zilliz Cloud 实例。它继承自 `BaseImportRequest<CloudImportRequest>`，并提供可链式调用的 `With...()` 方法，用于配置该请求。

将 `CloudImportRequest` 与 [CreateImportJobs](./DataImport-CreateImportJobs) 配合使用，以提交导入作业。使用 [GetImportJobProgress](./DataImport-GetImportJobProgress) 或 [ListImportJobs](./DataImport-ListImportJobs) 检查已提交作业的状态。

## 构造函数\{#constructor}

### CloudImportRequest()\{#cloudimportrequest}

```cpp
CloudImportRequest() = default;
```

创建一个空的云导入请求。

## 集群和项目设置\{#cluster-and-project-settings}

### ClusterId\{#clusterid}

```cpp
const std::string& ClusterId() const;
void SetClusterId(const std::string& cluster_id);
CloudImportRequest& WithClusterId(const std::string& cluster_id);
```

返回或设置集群 ID。`WithClusterId()` 设置该值并返回请求，以便链式配置其他设置。

### ProjectId\{#projectid}

```cpp
const std::string& ProjectId() const;
void SetProjectId(const std::string& project_id);
CloudImportRequest& WithProjectId(const std::string& project_id);
```

返回或设置用于项目 Database 部署的项目 ID。`WithProjectId()` 设置该值并返回请求，以便链式调用。

### RegionId\{#regionid}

```cpp
const std::string& RegionId() const;
void SetRegionId(const std::string& region_id);
CloudImportRequest& WithRegionId(const std::string& region_id);
```

返回或设置用于项目 Database 部署的区域 ID。`WithRegionId()` 设置该值并返回请求，以便链式调用。

## 对象存储\{#object-storage}

### ObjectUrls\{#objecturls}

```cpp
const std::vector<std::vector<std::string>>& ObjectUrls() const;
void SetObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
CloudImportRequest& WithObjectUrls(std::vector<std::vector<std::string>>&& object_urls);
```

返回或设置要导入的对象 URL。`WithObjectUrls()` 设置该值并返回请求，以便链式调用。

### ObjectUrl\{#objecturl}

```cpp
[[deprecated("Use ObjectUrls() instead")]] const std::string& ObjectUrl() const;
[[deprecated("Use SetObjectUrls() instead")]] void SetObjectUrl(const std::string& object_url);
[[deprecated("Use WithObjectUrls() instead")]] CloudImportRequest& WithObjectUrl(const std::string& object_url);
```

提供已弃用的单对象 URL 访问器。请改为使用相应的 `ObjectUrls` 方法。

### AccessKey\{#accesskey}

```cpp
const std::string& AccessKey() const;
void SetAccessKey(const std::string& access_key);
CloudImportRequest& WithAccessKey(const std::string& access_key);
```

返回或设置存储桶的 Access Key。`WithAccessKey()` 设置该值并返回请求，以便链式调用。

### SecretKey\{#secretkey}

```cpp
const std::string& SecretKey() const;
void SetSecretKey(const std::string& secret_key);
CloudImportRequest& WithSecretKey(const std::string& secret_key);
```

返回或设置存储桶的 Secret Key。`WithSecretKey()` 设置该值并返回请求，以便链式调用。

### Token\{#token}

```cpp
const std::string& Token() const;
void SetToken(const std::string& token);
CloudImportRequest& WithToken(const std::string& token);
```

返回或设置用于短期凭据的 token。`WithToken()` 设置该值并返回请求，以便链式调用。

## 序列化\{#serialization}

### ToJson\{#tojson}

```cpp
nlohmann::json ToJson() const override;
```

将该请求序列化为 REST 导入作业载荷。
