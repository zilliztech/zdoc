---
title: "VolumeBulkWriter | Python"
slug: /python/python/VolumeBulkWriter-VolumeBulkWriter
sidebar_label: "VolumeBulkWriter"
beta: false
added_since: v2.6.x
last_modified: v3.0.x
deprecate_since: false
notebook: false
description: "\"A VolumeBulkWriter instance writes local data as files to a Zilliz Cloud volume for bulk import. | Python\" | Python"
type: docx
token: KOiCdsfhvoyfgdxbzbFcZOHmnXf
sidebar_position: 3
keywords: 
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - Faiss vector database
  - zilliz
  - zilliz cloud
  - cloud
  - VolumeBulkWriter
  - pymilvus30
displayed_sidebar: pythonSidebar

---

# VolumeBulkWriter

Adds connection and local output-path behavior.

## Request Syntax\{#request-syntax}

```python
# include-start zilliz
VolumeBulkWriter(
    schema: CollectionSchema,
    remote_path: str,
    cloud_endpoint: str,
    api_key: str,
    volume_name: str,
    chunk_size: int = 1024 * MB,
    file_type: BulkFileType = BulkFileType.PARQUET,
    config: Optional[dict] = None,
    connect_type: ConnectType = ConnectType.AUTO,
    **kwargs,
)
# include-end
```

**PARAMETERS:**

- **schema** (*[CollectionSchema](./CollectionSchema-CollectionSchema)*)

    **[REQUIRED]**

    The schema of a target collection to which the rewritten data is to be imported.

- **remote_path** (*str*)

    **[REQUIRED]**

    The remote path in the volume that is to hold the rewritten data.

- **cloud_endpoint** (*str*)

    **[REQUIRED]**

    The endpoint of the Zilliz Cloud cluster that hosts the target volume.

- **api_key** (*str*)

    **[REQUIRED]**

    The API key used to authenticate with the Zilliz Cloud cluster.

- **volume_name** (*str*)

    **[REQUIRED]**

    The name of the target volume.

- **chunk_size** (*int*)

    The maximum size of a file segment.

    While rewriting your raw data, Milvus splits your raw data into segments.

    The value defaults to **1,073,741,824** in bytes, which is **1,024** MB.

- **file_type** (*[BulkFileType](./DataImport-BulkFileType)*)

    The type of the output file.

    The value defaults to **BulkFileType.PARQUET**. 

    Possible options are **BulkFileType.NUMPY**, **BulkFileType.JSON**, **BulkFileType.PARQUET**, **BulkFileType.CSV**, **BulkFileType.JSONL**.

- **config** (*dict*)

    Additional configurations for the writer.

- **connect_type** (*ConnectType*)

    The connection type used to access the target volume.

    The value defaults to **ConnectType.AUTO**.

    The `ConnectType` enum supports the following values:

    - **ConnectType.AUTO**

        Automatically resolves the endpoint based on the cloud and region.

    - **ConnectType.INTERNAL**

        Connects over the internal endpoint of the cluster.

    - **ConnectType.PUBLIC**

        Connects over the public endpoint of the cluster.

**RETURN TYPE:**

*VolumeBulkWriter*

**RETURNS:**

A writer that stages bulk files locally and uploads committed files to the configured Zilliz Cloud volume.

**EXCEPTIONS:**

- **[MilvusException](./Exceptions-MilvusException)**
Raised when the server rejects the request or the RPC fails. Inspect the server error message for exact failure details.

## Properties\{#properties}

- **data_path** (*str*)

    The remote path in the volume that holds the uploaded data.

- **batch_files** (*list*)

    A list of the remote files uploaded to the volume.

## Methods\{#methods}

- **get_volume_upload_result()**

    Returns the metadata of the uploaded data in the target volume.

    **RETURN TYPE:**

    *dict*

    **RETURNS:**

    A dictionary with the following keys:

    - **volume_name** (*str*)

        The name of the target volume.

    - **volumeName** (*str*)

        The name of the target volume.

    - **path** (*str*)

        The remote path in the volume that holds the uploaded data.

## Example\{#example}

```python
# include-start zilliz
from pymilvus import CollectionSchema, FieldSchema, DataType
from pymilvus.bulk_writer import VolumeBulkWriter

# Set up a schema
schema = CollectionSchema(fields=[
    FieldSchema(name="id", dtype=DataType.INT64, is_primary=True),
    FieldSchema(name="vector", dtype=DataType.FLOAT_VECTOR, dim=5),
    ]
)

# Set up a volume bulk writer
writer = VolumeBulkWriter(
    schema=schema,
    remote_path="/remote/output",
    cloud_endpoint="https://api.cloud.zilliz.com",
    api_key="YOUR_API_KEY",
    volume_name="book-volume",
)

# Append a row to the writer
writer.append_row(
    {"id": 0, "vector": [0.1, 0.4, -0.8, -0.2, 0.4]}
)

# Commit the appended data and upload it to the volume
def callback():
    print("Commit completes")

writer.commit(call_back=callback)
# include-end
```
