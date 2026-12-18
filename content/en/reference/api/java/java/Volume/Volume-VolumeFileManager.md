---
title: "VolumeFileManager | Java"
slug: /java/java/Volume-VolumeFileManager
sidebar_label: "VolumeFileManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "Use `VolumeFileManager` to upload files to a Zilliz Cloud volume. | Java"
type: docx
token: DK7ZdxRCyoepyxx0odzcH66xnu3
sidebar_position: 2
keywords: 
  - open source vector db
  - vector database example
  - rag vector database
  - what is vector db
  - zilliz
  - zilliz cloud
  - cloud
  - VolumeFileManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeFileManager

Use `VolumeFileManager` to upload files to a Zilliz Cloud volume.

## Constructor\{#constructor}

```java
public VolumeFileManager(VolumeFileManagerParam parameters)
```

Build `parameters` with `VolumeFileManagerParam.newBuilder()`.

**PARAMETERS:**

- **cloudEndpoint** (*String*) -

    **[REQUIRED]**

    The Zilliz Cloud endpoint, which is `https://api.cloud.zilliz.com`.

- **apiKey** (*String*) -

    **[REQUIRED]**

    Your Zilliz Cloud API key with sufficient permissions to manage volumes on Zilliz Cloud's Control Plane. To obtain a Zilliz Cloud API key, follow the steps on [API Keys](https://docs.zilliz.com/docs/manage-api-keys).

- **volumeName** (*String*) -

    **[REQUIRED]**

    The name of the target volume of this operation.

- **connectType** (*ConnectType*) — The connection strategy. Defaults to `ConnectType.AUTO`.

## Methods\{#methods}

- [uploadFiles()](./VolumeFileManager-uploadFiles)
- [uploadFilesAsync()](./VolumeFileManager-uploadFilesAsync)
- [shutdownGracefully()](./VolumeFileManager-shutdownGracefully)

## Example\{#example}

```java
import io.milvus.bulkwriter.VolumeFileManager;
import io.milvus.bulkwriter.VolumeFileManagerParam;

VolumeFileManagerParam volumeFileManagerParam = VolumeFileManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .withVolumeName("my_volume")
    .build();

VolumeFileManager volumeFileManager = new VolumeFileManager(volumeFileManagerParam);
```
