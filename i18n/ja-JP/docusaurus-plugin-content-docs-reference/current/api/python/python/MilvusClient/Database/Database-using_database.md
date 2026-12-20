---
title: "using_database() | Python"
slug: /python/python/Database-using_database
sidebar_label: "using_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"この操作は、現在使用中のデータベースを変更します。 | Python"
type: docx
token: OCfid8DdPo1ga1x24JZcV92xnwd
sidebar_position: 7
keywords: 
  - RAG
  - NLP
  - ニューラルネットワーク
  - ディープラーニング
  - zilliz
  - zilliz cloud
  - クラウド
  - using_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# using_database()

<Admonition type="warning" icon="🚧" title="Warning">

**非推奨です。**

このメソッドは非推奨です。代わりに [use_database()](./Database-use_database) を使用してください。

</Admonition>

この操作は、現在使用中のデータベースを変更します。

## リクエスト構文\{#request-syntax}

```python
using_database(
    db_name: str, 
    **kwargs,
)
```

**パラメーター：**

- **db_name** (*string*)

    **[必須]**

    使用するデータベースの名前です。

**戻り値の型：**

*NoneType*

**戻り値：**

*None*

**例外：**

- `MilvusException`

    この操作中に何らかのエラーが発生した場合にスローされます。

## 例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.using_database("my_db")
```
