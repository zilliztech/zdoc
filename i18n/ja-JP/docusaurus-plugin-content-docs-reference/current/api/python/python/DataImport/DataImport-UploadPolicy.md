---
title: "UploadPolicy | Python"
slug: /python/python/DataImport-UploadPolicy
sidebar_label: "UploadPolicy"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "アップロード中にターゲットオブジェクトをスキップできるかどうかを VolumeFileManager が判定する方法を定義する列挙型です。 | Python"
type: origin
token: shared-DataImport-UploadPolicy
displayed_sidebar: pythonSidebar

---

# UploadPolicy

アップロード中にターゲットオブジェクトをスキップできるかどうかを [VolumeFileManager](./DataImport-VolumeFileManager) が判定する方法を定義する列挙型です。

```python
class UploadPolicy(str, Enum):
    OVERWRITE = "OVERWRITE"
    SKIP_IF_EXISTS = "SKIP_IF_EXISTS"
    SKIP_IF_SAME_SIZE = "SKIP_IF_SAME_SIZE"
    SIZE_AND_MTIME = "SIZE_AND_MTIME"
```

**定数：**

- **OVERWRITE** (*"OVERWRITE"*)

    常にファイルをアップロードし、ターゲットオブジェクトを上書きします。

- **SKIP_IF_EXISTS** (*"SKIP_IF_EXISTS"*)

    ターゲットオブジェクトがすでに存在する場合、アップロードをスキップします。

- **SKIP_IF_SAME_SIZE** (*"SKIP_IF_SAME_SIZE"*)

    リモートオブジェクトのサイズがローカルファイルと一致する場合、アップロードをスキップします。

- **SIZE_AND_MTIME** (*"SIZE_AND_MTIME"*)

    サイズが一致し、かつローカルファイルがリモートオブジェクトより新しくない場合、アップロードをスキップします。

## メソッド\{#methods}

- **should_skip()**

    このポリシーと指定されたファイル属性に基づいて、オブジェクトのアップロードをスキップすべきかどうかを決定します。

    **戻り値の型：**

    *bool*

    **戻り値：**

    オブジェクトをスキップする場合は **True**、それ以外の場合は **False** です。
