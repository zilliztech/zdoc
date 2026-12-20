---
title: "UploadProgress | Python"
slug: /python/python/DataImport-UploadProgress
sidebar_label: "UploadProgress"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "卷文件上传进度的只读快照，会传递给 VolumeFileManager.upload_file_to_volume() 的 **progress_callback**。 | Python"
type: origin
token: shared-DataImport-UploadProgress
displayed_sidebar: pythonSidebar

---

# UploadProgress

卷文件上传进度的只读快照，会传递给 [VolumeFileManager.upload_file_to_volume()](./DataImport-VolumeFileManager) 的 **progress_callback**。

```python
@dataclass(frozen=True)
class UploadProgress:
    uploaded_bytes: int
    total_bytes: int
    completed_files: int
    total_files: int
    current_file: str
    current_file_uploaded_bytes: int
    current_file_total_bytes: int
    percent: float
```

**属性：**

- **uploaded_bytes**（*int*）

    目前已上传的字节数。

- **total_bytes**（*int*）

    要上传的总字节数。

- **completed_files**（*int*）

    已完全上传的文件数。

- **total_files**（*int*）

    要上传的文件总数。

- **current_file**（*str*）

    当前正在上传的文件路径。

- **current_file_uploaded_bytes**（*int*）

    当前文件已上传的字节数。

- **current_file_total_bytes**（*int*）

    当前文件的总字节数。

- **percent**（*float*）

    整体上传进度，以 0 到 100 的百分比表示。
