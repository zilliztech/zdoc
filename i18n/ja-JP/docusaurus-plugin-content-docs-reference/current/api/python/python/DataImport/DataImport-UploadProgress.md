---
title: "UploadProgress | Python"
slug: /python/python/DataImport-UploadProgress
sidebar_label: "UploadProgress"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "ボリュームファイルのアップロード進捗の読み取り専用スナップショットで、VolumeFileManager.upload_file_to_volume() の **progress_callback** に渡されます。 | Python"
type: origin
token: shared-DataImport-UploadProgress
displayed_sidebar: pythonSidebar

---

# UploadProgress

ボリュームファイルのアップロード進捗の読み取り専用スナップショットです。[VolumeFileManager.upload_file_to_volume()](./DataImport-VolumeFileManager) の **progress_callback** に渡されます。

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

- **uploaded_bytes** (*int*)

    これまでにアップロードされたバイト数です。

- **total_bytes** (*int*)

    アップロードする合計バイト数です。

- **completed_files** (*int*)

    アップロードが完了したファイル数です。

- **total_files** (*int*)

    アップロードする合計ファイル数です。

- **current_file** (*str*)

    現在アップロード中のファイルのパスです。

- **current_file_uploaded_bytes** (*int*)

    現在のファイルについてアップロードされたバイト数です。

- **current_file_total_bytes** (*int*)

    現在のファイルの合計バイト数です。

- **percent** (*float*)

    0 から 100 までのパーセンテージで表される全体的なアップロード進捗です。
