---
title: "VolumeManager | Python"
slug: /python/python/DataImport-VolumeManager
sidebar_label: "VolumeManager"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "`VolumeManager` 实例维护与 Zilliz Cloud 的 Volume 服务之间的连接。在创建、列出或删除存储卷之前，您需要初始化 `VolumeManager` 实例。 | Python"
type: docx
token: G5c6dxWkno5FRAxeDMycR6AVntf
sidebar_position: 5
keywords: 
  - 向量搜索
  - knn 算法
  - HNSW
  - 什么是非结构化数据
  - zilliz
  - zilliz cloud
  - 云
  - VolumeManager
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeManager

**VolumeManager** 实例管理 Zilliz Cloud 存储卷，包括创建、删除、描述和列出存储卷。

```python
class pymilvus.VolumeManager
```

## 构造函数\{#constructor}

使用一组参数（例如 **cloud_endpoint**、**api_key** 等）构造 **VolumeManager** 对象。

```python
from pymilvus.bulk_writer import VolumeManager

manager = VolumeManager(
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
)
```

**参数：**

- **cloud_endpoint** （*str*）

    **[必需]**

    固定的云端 Endpoint URL。国际区域请使用 `https://api.cloud.zilliz.com`；中国区域请使用 `https://api.cloud.zilliz.com.cn`。

- **api_key** （*str*）

    **[必需]**

    与您的组织或集群关联的 API key。

**返回类型：**

*VolumeManager*

**返回：**

**VolumeManager** 对象。

## 方法\{#methods}

- **create_volume()**

    在指定的项目和区域下创建存储卷。

    **参数：**

    - **project_id** （*str*）

        **[必需]**

        项目的 ID。

    - **region_id** （*str*）

        **[必需]**

        区域的 ID。

    - **volume_name** （*str*）

        **[必需]**

        存储卷的名称。

    - **volume_type** （*str*）

        存储卷的类型。可选值为 **MANAGED** 或 **EXTERNAL**。未设置时，该值默认为 **MANAGED**。

    - **storage_integration_id** （*str*）

        存储集成 ID，**EXTERNAL** 存储卷类型需要此参数。

    - **path** （*str*）

        **EXTERNAL** 存储卷类型的存储路径。如果未设置，该值默认为存储集成的根目录。如果设置了该值，路径必须以 `/` 结尾。

- **delete_volume()**

    删除存储卷。

    **参数：**

    - **volume_name** （*str*）

        **[必需]**

        要删除的存储卷的名称。

- **describe_volume()**

    获取特定存储卷的详细信息。

    **参数：**

    - **volume_name** （*str*）

        **[必需]**

        要描述的存储卷的名称。

- **list_volumes()**

    分页查询指定项目下的存储卷列表。

    **参数：**

    - **project_id** （*str*）

        **[必需]**

        项目的 ID。

    - **current_page** （*int*）

        当前页码。该值默认为 **1**。

    - **page_size** （*int*）

        每页大小。该值默认为 **10**。

    - **volume_type** （*str*）

        按存储卷类型筛选。可选值为 **MANAGED** 或 **EXTERNAL**。
