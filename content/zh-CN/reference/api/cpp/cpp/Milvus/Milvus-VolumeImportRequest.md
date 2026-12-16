---
title: "VolumeImportRequest | C++"
slug: /cpp/cpp/Milvus-VolumeImportRequest
sidebar_label: "VolumeImportRequest"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "`VolumeImportRequest` 描述一个从 Zilliz 卷读取数据到 Zilliz Cloud 实例的导入作业。此请求类型仅适用于 Zilliz Cloud。 | C++"
type: origin
token: shared-Milvus-VolumeImportRequest
channel: next
sidebar_custom_props:
  channel: next
displayed_sidebar: cppSidebar

---

# VolumeImportRequest

`VolumeImportRequest` 描述一个从 Zilliz 卷读取数据到 Zilliz Cloud 实例的导入作业。此请求类型仅适用于 Zilliz Cloud。

该请求存储目标集群 ID、源卷名称以及要导入的数据路径。调用 `ToJson()` 将这些值序列化为导入作业所用的 REST 负载。默认构造的请求具有空的集群 ID、卷名称和数据路径 Collection。

```cpp
class VolumeImportRequest : public BaseImportRequest<VolumeImportRequest>
```

## 构造函数\{#constructor}

### `VolumeImportRequest()`\{#volumeimportrequest}

创建一个空的卷导入请求。

## 集群 ID\{#cluster-id}

集群 ID 用于标识接收所导入数据的 Zilliz Cloud 集群。

### `const std::string& ClusterId() const`\{#const-stdstringand-clusterid-const}

返回已配置的集群 ID。

### `void SetClusterId(const std::string& cluster_id)`\{#void-setclusteridconst-stdstringand-clusterid}

设置集群 ID。

**参数**

- `cluster_id`：目标 Zilliz Cloud 集群的 ID。

### `VolumeImportRequest& WithClusterId(const std::string& cluster_id)`\{#volumeimportrequestand-withclusteridconst-stdstringand-clusterid}

设置集群 ID，并返回该请求以支持方法链式调用。

**参数**

- `cluster_id`：目标 Zilliz Cloud 集群的 ID。

## 卷名称\{#volume-name}

卷名称用于标识包含待导入数据的 Zilliz 卷。

### `const std::string& VolumeName() const`\{#const-stdstringand-volumename-const}

返回已配置的卷名称。

### `void SetVolumeName(const std::string& volume_name)`\{#void-setvolumenameconst-stdstringand-volumename}

设置卷名称。

**参数**

- `volume_name`：源 Zilliz 卷的名称。

### `VolumeImportRequest& WithVolumeName(const std::string& volume_name)`\{#volumeimportrequestand-withvolumenameconst-stdstringand-volumename}

设置卷名称，并返回该请求以支持方法链式调用。

**参数**

- `volume_name`：源 Zilliz 卷的名称。

## 数据路径\{#data-paths}

数据路径用于标识要从卷中导入的数据。路径表示为路径组的 Collection。

### `const std::vector<std::vector<std::string>>& DataPaths() const`\{#const-stdvectorlessstdvectorlessstdstringgreatergreaterand-datapaths-const}

返回已配置的数据路径。

### `void SetDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#void-setdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

设置数据路径。该请求通过移动语义取得所提供 Collection 的所有权。

**参数**

- `data_paths`：要导入的数据路径。

### `VolumeImportRequest& WithDataPaths(std::vector<std::vector<std::string>>&& data_paths)`\{#volumeimportrequestand-withdatapathsstdvectorlessstdvectorlessstdstringgreatergreaterandand-datapaths}

设置数据路径，并返回该请求以支持方法链式调用。该请求通过移动语义取得所提供 Collection 的所有权。

**参数**

- `data_paths`：要导入的数据路径。

## 序列化\{#serialization}

### `nlohmann::json ToJson() const override`\{#nlohmannjson-tojson-const-override}

将请求序列化为 REST 导入作业负载。该负载包含已配置的集群 ID、卷名称和数据路径。

## 示例\{#example}

```cpp
#include "milvus/request/import/VolumeImportRequest.h"

VolumeImportRequest request;
request.WithClusterId("YOUR_CLUSTER_ID")
       .WithVolumeName("YOUR_VOLUME_NAME")
       .WithDataPaths({
           {"YOUR_DATA_PATH_1", "YOUR_DATA_PATH_2"}
       });

nlohmann::json payload = request.ToJson();
```

## 相关主题\{#related-topics}

- [CreateImportJobs](./DataImport-CreateImportJobs)
