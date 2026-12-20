---
title: "remove_file_resource() | Python"
slug: /python/python/FileResource-remove_file_resource
sidebar_label: "remove_file_resource()"
beta: PRIVATE
added_since: v3.0.x
last_modified: false
deprecate_since: false
notebook: false
description: "从 Milvus 集群中移除先前通过 `addfileresource()` 注册的文件资源。此调用具有幂等性：移除当前未注册的名称会成功完成，且不会引发异常。 | Python"
type: docx
token: DLsXdlRA3odugzx4sIccnBVKn0d
sidebar_position: 3
keywords: 
  - 向量化
  - k 最近邻算法
  - ANNS
  - 向量搜索
  - Zilliz
  - Zilliz Cloud
  - 云
  - remove_file_resource()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# remove_file_resource()

从 Milvus 集群中移除先前通过 `add_file_resource()` 注册的文件资源。此调用具有幂等性：移除当前未注册的名称会成功完成，且不会引发异常。

**异常：**

- **[MilvusException](./Exceptions-MilvusException)**

    此操作期间发生任何错误时，都会引发此异常。

## 请求语法\{#request-syntax}

```python
remove_file_resource(
    name: str,
    timeout: float | None = None,
    **kwargs
)
```

**参数：**

- **name** （*str*）
 要移除的资源名称，即最初传递给 `add_file_resource()` 的名称。

- **timeout** （*float* | *None*）
 此操作的超时时长（以秒为单位）。值为 `None` 表示不应用超时。

**返回类型：**

*None*

**返回：**

*None*

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(
    uri="YOUR_CLUSTER_ENDPOINT",
    token="YOUR_CLUSTER_TOKEN",
)

client.remove_file_resource(name="zh_terms")

# Removing a name that is not currently registered is a no-op.
client.remove_file_resource(name="already_gone")
```

