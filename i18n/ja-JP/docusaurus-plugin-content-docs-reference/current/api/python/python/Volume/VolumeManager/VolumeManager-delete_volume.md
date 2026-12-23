---
title: "delete_volume() | Python"
slug: /python/python/VolumeManager-delete_volume
sidebar_label: "delete_volume()"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "この操作は、ボリュームを削除します。 | Python"
type: docx
token: FbzLd0f5ToAPRdxa8XWcWfUwnwe
sidebar_position: 2
keywords: 
  - ベクトルデータベース
  - IVF
  - knn
  - 画像検索
  - zilliz
  - zilliz cloud
  - クラウド
  - delete_volume()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# delete_volume()

この操作は、ボリュームを削除します。この操作は Zilliz Cloud でのみ利用できます。

## リクエスト構文\{#request-syntax}

```python
delete_volume(
    volume_name: str
)
```

**パラメーター**

- **volume_name** (*str*) -

    **[必須]**

    削除するボリュームの名前です。

**戻り値の型**

*None*

**戻り値**

None

## 例\{#example}

```python
from pymilvus.bulk_writer.volume_manager import VolumeManager

volume_manager = VolumeManager(
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY"
)

volume_manager.delete_volume(
    volume_name="my_volume"
)

print(f"\nVolume my_volume deleted")

# Volume my_volume deleted
```
