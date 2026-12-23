---
title: "list_volumes() | Python"
slug: /python/python/VolumeManager-list_volumes
sidebar_label: "list_volumes()"
beta: false
added_since: false
last_modified: false
deprecate_since: false
notebook: false
description: "この操作では、プロジェクト内のボリュームをページネーション付きで一覧表示します。 | Python"
type: docx
token: SyiHdehPHoO4l4x11tqcjzpOnLd
sidebar_position: 4
keywords: 
  - OpenAI ベクトルデータベース
  - 自然言語処理データベース
  - 低コストのベクトルデータベース
  - マネージドベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - list_volumes()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# list_volumes()

この操作では、プロジェクト内のボリュームをページネーション付きで一覧表示します。

この操作は Zilliz Cloud でのみ使用できます。

## リクエスト構文\{#request-syntax}

```python
list_volumes(
    project_id: str,
    current_page: int = 1,
    page_size: int = 10,
    volume_type: Optional[str] = None,
) -> requests.Response
```

**パラメーター：**

- **project_id**（*str*） -<br/>
  **[必須]**<br/>
  ボリュームを一覧表示する Zilliz Cloud プロジェクトの ID です。

- **current_page**（*int*） -<br/>
  デフォルト：`1`<br/>
  返す 1 から始まるページ番号です。

- **page_size**（*int*） -<br/>
  デフォルト：`10`<br/>
  1 ページあたりに返すボリュームの最大数です。

- **volume_type**（*Optional[str]*） -<br/>
  デフォルト：`None`<br/>
  結果をフィルタリングするボリュームタイプです。サポートされている値は `MANAGED` および `EXTERNAL` です。

**戻り値の型：**

*requests.Response*

**戻り値：**

プロジェクトのボリュームの 1 ページ分を含む HTTP レスポンスです。

**例外：**

- **MilvusException**<br/>
  サーバーがリクエストを拒否した場合、または RPC が失敗した場合にスローされます。失敗の正確な詳細については、サーバーのエラーメッセージを確認してください。

## 例\{#examples}

この例では、ボリュームの一覧表示方法を示します。

```python
from pymilvus.bulk_writer import VolumeFileManager, VolumeManager

manager = VolumeManager(cloud_endpoint="https://api.cloud.zilliz.com", api_key="YOUR_API_KEY")
manager.create_volume(project_id="proj-xxxx", region_id="aws-us-west-2", volume_name="book-volume", volume_type="EXTERNAL")
manager.describe_volume("book-volume")
manager.list_volumes(project_id="proj-xxxx", volume_type="EXTERNAL")

file_manager = VolumeFileManager(cloud_endpoint="https://api.cloud.zilliz.com", api_key="YOUR_API_KEY", volume_name="book-volume")
file_manager.upload_file_to_volume(source_file_path="./data/books.parquet", target_volume_path="datasets/books/books.parquet", upload_concurrency=4)
```
