---
title: "VolumeFileManager | Java"
slug: /java/java/Volume-VolumeFileManager
sidebar_label: "VolumeFileManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "`VolumeFileManager` を使用して、Zilliz Cloud のボリュームにファイルをアップロードします。 | Java"
type: docx
token: DK7ZdxRCyoepyxx0odzcH66xnu3
sidebar_position: 2
keywords: 
  - オープンソースのベクトルデータベース
  - ベクトルデータベースの例
  - RAG ベクトルデータベース
  - ベクトルデータベースとは
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeFileManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeFileManager

`VolumeFileManager` を使用して、Zilliz Cloud のボリュームにファイルをアップロードします。

## コンストラクター\{#constructor}

```java
public VolumeFileManager(VolumeFileManagerParam parameters)
```

`VolumeFileManagerParam.newBuilder()` を使用して `parameters` を構築します。

**パラメーター:**

- **cloudEndpoint** (*String*) -

    **[必須]**

    Zilliz Cloud のエンドポイントは `https://api.cloud.zilliz.com` です。

- **apiKey** (*String*) -

    **[必須]**

    Zilliz Cloud のコントロールプレーンでボリュームを管理するための十分な権限を持つ Zilliz Cloud API キーです。Zilliz Cloud API キーを取得するには、[API Keys](https://docs.zilliz.com/docs/manage-api-keys) の手順に従ってください。

- **volumeName** (*String*) -

    **[必須]**

    この操作の対象となるボリュームの名前です。

- **connectType** (*ConnectType*) — 接続戦略です。デフォルト値は `ConnectType.AUTO` です。

## メソッド\{#methods}

- [uploadFiles()](./VolumeFileManager-uploadFiles)
- [uploadFilesAsync()](./VolumeFileManager-uploadFilesAsync)
- [shutdownGracefully()](./VolumeFileManager-shutdownGracefully)

## 例\{#example}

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
