---
title: "VolumeFileManager | Python"
slug: /python/python/DataImport-VolumeFileManager
sidebar_label: "VolumeFileManager"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "`VolumeFileManager` 实例维护与特定 Zilliz Cloud 托管存储卷的连接。在将数据文件上传到存储卷之前，您需要初始化一个 `VolumeFileManager` 实例。 | Python"
type: docx
token: IbWgdAwWOoTa1exF2LicP9henJJ
sidebar_position: 2
keywords: 
  - Zilliz Database
  - 非结构化数据
  - 向量 Database
  - IVF
  - zilliz
  - Zilliz Cloud
  - 云
  - VolumeFileManager
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeFileManager

**VolumeFileManager** 实例管理将本地文件上传到 Zilliz Cloud 存储卷的过程。

```python
class pymilvus.VolumeFileManager
```

## 构造函数\{#constructor}

使用一组参数构造 **VolumeFileManager** 对象，例如 **cloud_endpoint**、**api_key**、**volume_name** 等。

```python
from pymilvus.bulk_writer import VolumeFileManager

manager = VolumeFileManager(
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    volume_name="book-volume",
)
```

**参数：**

- **cloud_endpoint**（*str*）

    **[必需]**

    固定的云 Endpoint URL。对于国际区域，请使用 `https://api.cloud.zilliz.com`；对于中国区域，请使用 `https://api.cloud.zilliz.com.cn`。

- **api_key**（*str*）

    **[必需]**

    与您的组织关联的 API key。

- **volume_name**（*str*）

    **[必需]**

    存储卷的名称。

- **connect_type**（*ConnectType*）

    用于访问存储卷的连接类型。

    该值默认为 **ConnectType.AUTO**，当可通过内部 Endpoint 访问存储卷时使用内部 Endpoint，否则使用公共 Endpoint。您也可以强制使用内部 Endpoint 或公共 Endpoint。

**返回类型：**

*VolumeFileManager*

**返回：**

一个 **VolumeFileManager** 对象。

## 方法\{#methods}

- **upload_file_to_volume()**

    使用分页的存在性检查将本地文件或目录上传到存储卷。

    **参数：**

    - **source_file_path**（*str*）

        **[必需]**

        要上传的本地文件或目录的路径。

    - **target_volume_path**（*str*）

        **[必需]**

        存储卷中的目标路径。包含 `..` Segment 的路径会被拒绝。

    - **upload_concurrency**（*int*）

        同时上传的最大文件数。该值默认为 **5**。

    - **max_retries**（*int*）

        可重试失败时的额外尝试次数。值为 **0** 时禁用重试。该值默认为 **5**。

    - **retry_interval**（*float*）

        重试之间等待的秒数。该值默认为 **5.0**。

    - **progress_callback**（*Callable[[UploadProgress], None]*）

        一个可选回调，在上传期间接收限流的 [UploadProgress](./DataImport-UploadProgress) 快照。该值默认为 **None**。

    - **part_size**（*int*）

        分片上传的分片大小，单位为字节。值为 **0** 时自动选择分片大小。该值默认为 **0**。

    - **upload_policy**（*[UploadPolicy](./DataImport-UploadPolicy)*）

        用于判断是否可以跳过目标对象的策略。该值默认为 **UploadPolicy.SKIP_IF_SAME_SIZE**。

    - **temporary_directory**（*str*）

        用于临时上传清单的目录。该值默认为 **None**，此时使用系统临时目录。

    **返回类型：**

    *dict*

    **返回：**

    包含以下键的字典：

    - **volumeName**（*str*）

        目标存储卷的名称。

    - **volume_name**（*str*）

        目标存储卷的名称。

    - **path**（*str*）

        存储卷中保存已上传数据的目标路径。
