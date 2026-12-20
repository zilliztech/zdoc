---
title: "optimize() | Python"
slug: /python/python/Management-optimize
sidebar_label: "optimize()"
beta: false
added_since: v2.6.x
last_modified: false
deprecate_since: false
notebook: false
description: "- isl0 (bool) - | Python"
type: docx
token: MhRidjHwYorxaexS8WXcaxWQnjd
sidebar_position: 26
keywords: 
  - オープンソースのベクトルデータベース
  - ベクトルインデックス
  - オープンソースのベクトルデータベース
  - オープンソースのベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - optimize()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# optimize()

この操作は、クエリパフォーマンスを向上させるためにセグメントサイズを調整するよう、コレクションを最適化します。

<Admonition type="warning" icon="🚧" title="Warning">

これは、本番環境以外での使用に限られるプレビュー版の機能です（ベンチマーク、POC）。

</Admonition>

このメソッドは、以下の操作を実行します。

1. すべてのインデックスの構築が完了するまで待機します。
2. 任意のターゲットサイズを指定して、強制マージ Compaction をトリガーします。
3. Compaction が完了するまで待機します。
4. インデックスの再構築が完了するまで待機します。
5. コレクションがロードされている場合は、コレクションのロードを更新します。

## リクエスト構文\{#request-syntax}

```python
client.optimize(
    collection_name: str,
    target_size: Optional[str] = None,
    wait: bool = True,
    timeout: Optional[float] = None
) -> Union[OptimizeResult, OptimizeTask]
```

**パラメーター：**

- **collection_name** (*str*)

    **[必須]**

    最適化するコレクションの名前です。

- **target_size** (*Optional[str]*)

    ターゲットセグメントサイズです。形式：`"1000MB"`、`"1GB"`、`"1.2gb"`。指定しない場合は、システムのデフォルト値が使用されます。

- **wait** (*bool*)

    最適化の完了を待機するかどうかです。デフォルトは **True** です。**False** の場合、非同期追跡用の `OptimizeTask` を返します。

- **timeout** (*float*)

    最適化を待機する最大時間（秒）です。`wait=True` の場合にのみ適用されます。

**戻り値の型：**
*OptimizeResult | OptimizeTask*

`wait=True` の場合は `OptimizeResult` を返し、`wait=False` の場合は `OptimizeTask` を返します。

**戻り値：**

`wait=True` の場合は、以下のメンバーを持つ **OptimizeResult** を返します。

- **status** (*str*)

    最適化のステータスです（例：`"success"`）。

- **collection_name** (*str*)

    最適化されたコレクションの名前です。

- **compaction_id** (*int*)

    最適化によってトリガーされた Compaction の ID です。

- **target_size** (*str* | *None*)

    最適化に使用されたターゲットセグメントサイズです。

- **progress** (*list*)

    完了した進捗ステージのリストです。

`wait=False` の場合は、`done()`、`progress()`、`result()`、および `cancel()` をサポートする **OptimizeTask** を返します。

**例外：**

- **ParamError**

    `collection_name` が無効である場合、または `target_size` の形式が正しくない場合にスローされます。

- **[MilvusException](./Exceptions-MilvusException)**

    インデックスの構築に失敗した場合、Compaction に失敗した場合、またはタイムアウトが発生した場合に、この例外がスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient
import time

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN")

# Create a collection
client.create_collection(collection_name="book", dimension=5)

# Wait for completion
result = client.optimize(
    collection_name="book",
    target_size="1024MB",
    wait=True,
)
print(result)

# Run asynchronously
task = client.optimize(
    collection_name="book",
    target_size="1GB",
    wait=False,
)
while not task.done():
    print(f"Progress: {task.progress()}")
    time.sleep(1)
result = task.result()
print(result.status)
```
