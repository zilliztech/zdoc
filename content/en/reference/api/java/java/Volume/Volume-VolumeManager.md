---
title: "VolumeManager | Java"
slug: /java/java/Volume-VolumeManager
sidebar_label: "VolumeManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Use `VolumeManager` to create, describe, list, and delete Zilliz Cloud volumes. | Java"
type: docx
token: QHyGdm4FyoFwCzxDgUUc9yQrnPf
sidebar_position: 4
keywords: 
  - Dense vector
  - Hierarchical Navigable Small Worlds
  - Dense embedding
  - Faiss vector database
  - zilliz
  - zilliz cloud
  - cloud
  - VolumeManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeManager

Use `VolumeManager` to create, describe, list, and delete Zilliz Cloud volumes.

## Constructor\{#constructor}

```java
public VolumeManager(VolumeManagerParam parameters)
```

Build `parameters` with `VolumeManagerParam.newBuilder()`.

**PARAMETERS:**

- **cloudEndpoint** (*String*) -

    **[REQUIRED]**

    The Zilliz Cloud endpoint, which is `https://api.cloud.zilliz.com`.

- **apiKey** (*String*) -

    **[REQUIRED]**

    Your Zilliz Cloud API key with sufficient permissions to manage volumes on Zilliz Cloud's Volume service. To obtain a Zilliz Cloud API key, follow the steps on [API Keys](https://docs.zilliz.com/docs/manage-api-keys).

## Methods\{#methods}

- [createVolume()](./VolumeManager-createVolume)
- [describeVolume()](./VolumeManager-describeVolume)
- [listVolumes()](./VolumeManager-listVolumes)
- [deleteVolume()](./VolumeManager-deleteVolume)

## Example\{#example}

```java
import io.milvus.bulkwriter.VolumeManager;
import io.milvus.bulkwriter.VolumeManagerParam;

VolumeManagerParam volumeManagerParam = VolumeManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .build();

VolumeManager volumeManager = new VolumeManager(volumeManagerParam);
```
