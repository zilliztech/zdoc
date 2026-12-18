---
title: "deleteVolume() | Java"
slug: /java/java/VolumeManager-deleteVolume
sidebar_label: "deleteVolume()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "この操作は、ボリュームを削除します。 | Java"
type: docx
token: OalndLUMRoUqpMxr2QscYTCenre
sidebar_position: 2
keywords: 
  - ベクトル検索
  - 音声類似検索
  - エラスティックベクトルデータベース
  - Pinecone と Milvus
  - zilliz
  - zilliz cloud
  - クラウド
  - deleteVolume()
  - javaV230
displayed_sidebar: javaSidebar

---

# deleteVolume()

この操作は、ボリュームを削除します。

```java
public void deleteVolume(DeleteVolumeRequest request)
```

## リクエスト構文\{#request-syntax}

```java
volumeManager.deleteVolume(DeleteVolumeRequest.builder()
    .volumeName(volumeName)
    .build());
```

**パラメーター**

- **volumeName** (*String*) -

    **[必須]**

    削除するボリュームの名前です。

## 例\{#example}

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
