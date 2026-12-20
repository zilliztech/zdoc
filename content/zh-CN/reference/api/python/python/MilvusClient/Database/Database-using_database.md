---
title: "using_database() | Python"
slug: /python/python/Database-using_database
sidebar_label: "using_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "此操作会更改当前正在使用的 Database。 | Python"
type: docx
token: OCfid8DdPo1ga1x24JZcV92xnwd
sidebar_position: 7
keywords: 
  - RAG
  - NLP
  - 神经网络
  - 深度学习
  - Zilliz
  - Zilliz Cloud
  - 云
  - using_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

import Admonition from '@theme/Admonition';

# using_database()

<Admonition type="warning" icon="🚧" title="Warning">

**已弃用。**

此方法已弃用。请改用 [use_database()](./Database-use_database)。

</Admonition>

此操作会更改当前正在使用的 Database。

## 请求语法\{#request-syntax}

```python
using_database(
    db_name: str, 
    **kwargs,
)
```

**参数：**

- **db_name** （*string*）

    **[必需]**

    要使用的 Database 名称。

**返回类型：**

*NoneType*

**返回：**

*None*

**异常：**

- `MilvusException`

    如果此操作期间发生任何错误，则会引发此异常。

## 示例\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

# Create the database
client.create_database("my_db")

client.using_database("my_db")
```
