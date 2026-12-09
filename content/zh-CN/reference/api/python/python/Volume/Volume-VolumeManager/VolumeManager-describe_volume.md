---
title: "describe_volume() | Python"
slug: /python/python/VolumeManager-describe_volume
sidebar_label: "describe_volume()"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会返回特定存储卷的详细信息。 | Python"
type: docx
token: MwfQdhukeoxOh0xPLySc0wJjn5f
sidebar_position: 3
keywords: 
  - Annoy 向量搜索
  - Milvus
  - Zilliz
  - Milvus 向量 Database
  - Zilliz
  - Zilliz Cloud
  - 云
  - describe_volume()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';


# describe_volume()

此操作会返回特定存储卷的详细信息。

## 请求语法\{#request-syntax}

```python
describe_volume(
    volume_name: str,
) -> requests.Response
```

**参数：**

- **volume_name** (*str*) -<br/>
  **[必需]**<br/>
  要描述的 Zilliz Cloud 存储卷的名称。

**返回类型：**

*requests.Response*

**返回：**

包含所请求存储卷详细信息的 HTTP 响应。

**异常：**

- **MilvusException**<br/>
  当服务器拒绝请求或 RPC 失败时引发。请检查服务器错误消息以获取确切的失败详情。

## 示例\{#examples}

以下示例演示 describe volume 的用法。

```python
from pymilvus.bulk_writer import VolumeFileManager, VolumeManager

manager = VolumeManager(cloud_endpoint="https://api.cloud.zilliz.com.cn", api_key="YOUR_API_KEY")
manager.create_volume(project_id="proj-xxxx", region_id="ali-cn-hangzhou", volume_name="book-volume", volume_type="EXTERNAL")
manager.describe_volume("book-volume")
manager.list_volumes(project_id="proj-xxxx", volume_type="EXTERNAL")

file_manager = VolumeFileManager(cloud_endpoint="https://api.cloud.zilliz.com.cn", api_key="YOUR_API_KEY", volume_name="book-volume")
file_manager.upload_file_to_volume(source_file_path="./data/books.parquet", target_volume_path="datasets/books/books.parquet", upload_concurrency=4)
```
