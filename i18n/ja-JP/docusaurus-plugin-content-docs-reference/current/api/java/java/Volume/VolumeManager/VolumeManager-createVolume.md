---
title: "createVolume() | Java"
slug: /java/java/VolumeManager-createVolume
sidebar_label: "createVolume()"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "マネージドボリューム、またはストレージ統合に基づく外部ボリュームを作成します。 | Java"
type: docx
token: ZQwMd6bo5otETvxWWHDcUpTMn8g
sidebar_position: 1
keywords: 
  - マネージドベクトルデータベース
  - Pinecone ベクトルデータベース
  - 音声検索
  - セマンティック検索とは
  - zilliz
  - zilliz cloud
  - クラウド
  - createVolume()
  - javaV230
displayed_sidebar: javaSidebar

---

# createVolume()

マネージドボリューム、またはストレージ統合に基づく外部ボリュームを作成します。

```java
public void createVolume(CreateVolumeRequest request)
```

## リクエスト構文\{#request-syntax}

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

**ビルダーメソッド：**

- `projectId(String projectId)`

    Zilliz Cloud プロジェクトの ID です。

- `regionId(String regionId)`

    クラウドリージョンの ID です。

- `volumeName(String volumeName)`

    ボリュームの名前です。

- `type(String type)`

    ボリュームのタイプは `MANAGED` または `EXTERNAL` です。デフォルトは `MANAGED` です。

- `storageIntegrationId(String storageIntegrationId)`

    外部ボリュームで使用するストレージ統合の ID です。

- `path(String path)`

    外部ボリュームのストレージパスです。設定する場合、パスは `/` で終わる必要があります。設定しない場合は、ストレージ統合のルートが使用されます。

## 例\{#example}

ストレージ統合の `data/` ディレクトリの下に外部ボリュームを作成します。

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
