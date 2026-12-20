---
title: "alter_database_properties() | Python"
slug: /python/python/Database-alter_database_properties
sidebar_label: "alter_database_properties()"
beta: false
added_since: v2.5.x
last_modified: v2.6.x
deprecate_since: false
notebook: false
description: "\"This operation modifies the properties of the specified database. | Python"
type: docx
token: HCWBdorQdoONw2xaawacJWQkn1e
sidebar_position: 1
keywords: 
  - nearest neighbor search
  - Agentic RAG
  - rag llm architecture
  - private llms
  - zilliz
  - zilliz cloud
  - cloud
  - alter_database_properties()
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# alter_database_properties()

This operation modifies the properties of the specified database.

## Request Syntax\{#request-syntax}

```python
alter_database_properties(
    db_name: str, 
    properties: Dict,
    timeout: Optional[float] = None,
    **kwargs,
)
```

**PARAMETERS:**

- **db_name** (*string*)

    **[REQUIRED]**

    Name of the database whose properties are to be modified.

- **properties** (*dict* | *None*)

    Properties to modify and their values after the modification. Possible database properties are as follows:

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

    - **timezone** (*str*)

        Sets a default time zone for your database. The value must be a valid [IANA time zone identifier](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) (for example, **Asia/Shanghai**, **America/Chicago**, or **UTC**). For more information, refer to TIMESTAMPZ Field.

- **timeout** (*float* | *None*)

    The timeout duration for this operation. Setting this to *None* indicates that this operation timeouts when any response or error occurs.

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

# Create the database
client.create_database("my_db")

client.alter_database_properties(
    db_name="my_db",
    properties={"a": "f", "b": "g"}
)
```
