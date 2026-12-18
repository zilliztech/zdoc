---
title: "createVolume() | Java"
slug: /java/java/VolumeManager-createVolume
sidebar_label: "createVolume()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "创建由存储集成支持的托管卷或外部卷。 | Java"
type: docx
token: ZQwMd6bo5otETvxWWHDcUpTMn8g
sidebar_position: 1
keywords: 
  - 托管向量 Database
  - Pinecone 向量 Database
  - 音频搜索
  - 什么是语义搜索
  - zilliz
  - Zilliz Cloud
  - 云
  - createVolume()
  - javaV230
displayed_sidebar: javaSidebar

---

# createVolume()

创建由存储集成支持的托管卷或外部卷。

```java
public void createVolume(CreateVolumeRequest request)
```

## 请求语法\{#request-syntax}

```java
CreateVolumeRequest.builder()
    .projectId(projectId)
    .regionId(regionId)
    .volumeName(volumeName)
    .type(type)
    .storageIntegrationId(storageIntegrationId)
    .path(path)
    .build();
```

**构建器方法：**

- `projectId(String projectId)`

    Zilliz Cloud 项目的 ID。

- `regionId(String regionId)`

    云区域的 ID。

- `volumeName(String volumeName)`

    卷的名称。

- `type(String type)`

    卷类型：`MANAGED` 或 `EXTERNAL`。该值默认为 `MANAGED`。

- `storageIntegrationId(String storageIntegrationId)`

    外部卷使用的存储集成 ID。

- `path(String path)`

    外部卷的存储路径。如果设置了路径，该路径必须以 `/` 结尾；否则将使用存储集成的根目录。

## 示例\{#example}

在存储集成的 `data/` 目录下创建外部卷。

```java
volumeManager.createVolume(CreateVolumeRequest.builder()
    .projectId(PROJECT_ID)
    .regionId(REGION_ID)
    .volumeName("bulk-data")
    .type("EXTERNAL")
    .storageIntegrationId(STORAGE_INTEGRATION_ID)
    .path("data/")
    .build());
```
