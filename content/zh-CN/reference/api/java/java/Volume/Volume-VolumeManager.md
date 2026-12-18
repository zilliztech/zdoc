---
title: "VolumeManager | Java"
slug: /java/java/Volume-VolumeManager
sidebar_label: "VolumeManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "使用 `VolumeManager` 创建、描述、列出和删除 Zilliz Cloud 存储卷。 | Java"
type: docx
token: QHyGdm4FyoFwCzxDgUUc9yQrnPf
sidebar_position: 4
keywords: 
  - 稠密向量
  - 分层可导航小世界
  - 稠密嵌入
  - Faiss 向量 Database
  - zilliz
  - zilliz cloud
  - 云
  - VolumeManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeManager

使用 `VolumeManager` 创建、描述、列出和删除 Zilliz Cloud 存储卷。

## 构造函数\{#constructor}

```java
public VolumeManager(VolumeManagerParam parameters)
```

使用 `VolumeManagerParam.newBuilder()` 构建 `parameters`。

**参数：**

- **cloudEndpoint** （*String*） -

    **[必需]**

    Zilliz Cloud 的 Endpoint，即 `https://api.cloud.zilliz.com`。

- **apiKey** （*String*） -

    **[必需]**

    您的 Zilliz Cloud API key，需要具有足够的权限来管理 Zilliz Cloud Volume 服务上的存储卷。要获取 Zilliz Cloud API key，请按照 [API Keys](https://docs.zilliz.com/docs/manage-api-keys) 中的步骤操作。

## 方法\{#methods}

- [createVolume()](./VolumeManager-createVolume)
- [describeVolume()](./VolumeManager-describeVolume)
- [listVolumes()](./VolumeManager-listVolumes)
- [deleteVolume()](./VolumeManager-deleteVolume)

## 示例\{#example}

```java
import io.milvus.bulkwriter.VolumeManager;
import io.milvus.bulkwriter.VolumeManagerParam;

VolumeManagerParam volumeManagerParam = VolumeManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .build();

VolumeManager volumeManager = new VolumeManager(volumeManagerParam);
```
