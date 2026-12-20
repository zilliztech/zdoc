---
title: "create_database() | Python"
slug: /python/python/Database-create_database
sidebar_label: "create_database()"
beta: false
added_since: v2.5.x
last_modified: false
deprecate_since: false
notebook: false
description: "\"This operation creates a database. | Python"
type: docx
token: S278drWUVoRZ5fx8XkfcWaZfnwh
sidebar_position: 2
keywords: 
  - Neural Network
  - Deep Learning
  - Knowledge base
  - natural language processing
  - zilliz
  - zilliz cloud
  - cloud
  - create_database()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# create_database()

This operation creates a database.

## Request Syntax\{#request-syntax}

```python
create_database(
    db_name: str, 
    properties: Optional[dict] = None,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **db_name** (*string*)

    **[REQUIRED]**

    Name of the database to create.

- **properties** (*dict* | *None*)

    Properties of the database to be created. Possible database properties are as follows:

    - **database.replica.number** (*int*)

        Number of replicas for the database.

    - **database.resource_groups** (*[]str*)

        Resource groups dedicated to the database.

    - **database.diskQuota.mb** (*int*)

        Disk quota allocated to the database in megabytes (**MB**).

    - **database.max.collections** (*int*)

        Maximum number of collections allowed in the database.

    - **database.force.deny.writing** (*bool*)

        Whether to deny all write operations in the database.

    - **database.force.deny.reading** (*bool*)

        Whether to deny all read operations in the database.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to *None* indicates that it timeouts when a response arrives or an error occurs.

**RETURN TYPE:**

*NoneType*

**RETURNS:**

*None*

**EXCEPTIONS:**

- `MilvusException`

    Raised if any error occurs during this operation.

## Example\{#example}

```python
from pymilvus import MilvusClient

client = MilvusClient(uri="YOUR_CLUSTER_ENDPOINT", token="YOUR_CLUSTER_TOKEN") # db = "default" 

client.create_database(
    db_name="my_db"
)
```

