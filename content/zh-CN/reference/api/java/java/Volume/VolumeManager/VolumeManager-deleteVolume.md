---
title: "deleteVolume() | Java"
slug: /java/java/VolumeManager-deleteVolume
sidebar_label: "deleteVolume()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "此操作会删除一个卷。 | Java"
type: docx
token: OalndLUMRoUqpMxr2QscYTCenre
sidebar_position: 2
keywords: 
  - 向量检索
  - 音频相似度搜索
  - 弹性向量 Database
  - Pinecone vs Milvus
  - Zilliz
  - Zilliz Cloud
  - 云
  - deleteVolume()
  - javaV230
displayed_sidebar: javaSidebar

---

# deleteVolume()

此操作会删除一个卷。

```java
public void deleteVolume(DeleteVolumeRequest request)
```

## 请求语法\{#request-syntax}

```java
volumeManager.deleteVolume(DeleteVolumeRequest.builder()
    .volumeName(volumeName)
    .build());
```

**参数：**

- **volumeName** （*String*） -

    **[必需]**

    要删除的卷的名称。

## 示例\{#example}

```java
import io.milvus.bulkwriter.VolumeManager;
import io.milvus.bulkwriter.VolumeManagerParam;
import io.milvus.bulkwriter.request.volume.DeleteVolumeRequest;

VolumeManagerParam volumeManagerParam = VolumeManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .build();

VolumeManager volumeManager = new VolumeManager(volumeManagerParam);

DeleteVolumeRequest request = DeleteVolumeRequest.builder()
    .volumeName("my_volume")
    .build();

volumeManager.deleteVolume(request);

System.out.printf("\nVolume %s deleted%n", "my_volume");

// Volume my_volume deleted
```
