---
title: "VolumeFileManager | Java"
slug: /java/java/Volume-VolumeFileManager
sidebar_label: "VolumeFileManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "使用 `VolumeFileManager` 将文件上传到 Zilliz Cloud 存储卷。 | Java"
type: docx
token: DK7ZdxRCyoepyxx0odzcH66xnu3
sidebar_position: 2
keywords: 
  - 开源向量 DB
  - 向量 Database 示例
  - RAG 向量 Database
  - 什么是向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - VolumeFileManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeFileManager

使用 `VolumeFileManager` 将文件上传到 Zilliz Cloud 存储卷。

## 构造函数\{#constructor}

```java
public VolumeFileManager(VolumeFileManagerParam parameters)
```

使用 `VolumeFileManagerParam.newBuilder()` 构建 `parameters`。

**参数：**

- **cloudEndpoint** （*String*） -

    **[必需]**

    Zilliz Cloud 的 Endpoint，即 `https://api.cloud.zilliz.com`。

- **apiKey** （*String*） -

    **[必需]**

    您的 Zilliz Cloud API key 需要具有足够的权限来管理 Zilliz Cloud 控制平面上的存储卷。要获取 Zilliz Cloud API key，请按照 [API 密钥](https://docs.zilliz.com/docs/manage-api-keys)中的步骤操作。

- **volumeName** （*String*） -

    **[必需]**

    此次操作的目标存储卷的名称。

- **connectType** （*ConnectType*） — 连接策略。该值默认为 `ConnectType.AUTO`。

## 方法\{#methods}

- [uploadFiles()](./VolumeFileManager-uploadFiles)
- [uploadFilesAsync()](./VolumeFileManager-uploadFilesAsync)
- [shutdownGracefully()](./VolumeFileManager-shutdownGracefully)

## 示例\{#example}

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
