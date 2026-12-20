---
title: "UploadPolicy | Python"
slug: /python/python/DataImport-UploadPolicy
sidebar_label: "UploadPolicy"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "用于定义 VolumeFileManager 在上传期间如何决定是否可以跳过目标对象的枚举。 | Python"
type: origin
token: shared-DataImport-UploadPolicy
displayed_sidebar: pythonSidebar

---

# UploadPolicy

一个枚举，用于定义 [VolumeFileManager](./DataImport-VolumeFileManager) 在上传期间如何决定是否可以跳过目标对象。

```python
class UploadPolicy(str, Enum):
    OVERWRITE = "OVERWRITE"
    SKIP_IF_EXISTS = "SKIP_IF_EXISTS"
    SKIP_IF_SAME_SIZE = "SKIP_IF_SAME_SIZE"
    SIZE_AND_MTIME = "SIZE_AND_MTIME"
```

**常量：**

- **OVERWRITE** （*"OVERWRITE"*）

    始终上传文件并覆盖目标对象。

- **SKIP_IF_EXISTS** （*"SKIP_IF_EXISTS"*）

    如果目标对象已存在，则跳过上传。

- **SKIP_IF_SAME_SIZE** （*"SKIP_IF_SAME_SIZE"*）

    当远程对象的大小与本地文件的大小一致时，跳过上传。

- **SIZE_AND_MTIME** （*"SIZE_AND_MTIME"*）

    当大小一致且本地文件不比远程对象新时，跳过上传。

## 方法\{#methods}

- **should_skip()**

    根据此策略和给定的文件属性，确定是否应跳过对象的上传。

    **返回类型：**

    *bool*

    **返回：**

    如果应跳过该对象，则返回 **True**；否则返回 **False**。
