---
title: "VolumeManager | Java"
slug: /java/java/Volume-VolumeManager
sidebar_label: "VolumeManager"
beta: false
added_since: FALSE
last_modified: FALSE
deprecate_since: false
notebook: false
description: "`VolumeManager` を使用して、Zilliz Cloud ボリュームの作成、詳細の取得、一覧表示、および削除を行います。 | Java"
type: docx
token: QHyGdm4FyoFwCzxDgUUc9yQrnPf
sidebar_position: 4
keywords: 
  - デンスベクトル
  - 階層型ナビゲート可能スモールワールド
  - 密な埋め込み
  - Faiss ベクトルデータベース
  - zilliz
  - zilliz cloud
  - クラウド
  - VolumeManager
  - javaV230
displayed_sidebar: javaSidebar

---

# VolumeManager

`VolumeManager` を使用して、Zilliz Cloud ボリュームの作成、詳細の取得、一覧表示、および削除を行います。

## コンストラクター\{#constructor}

```java
public VolumeManager(VolumeManagerParam parameters)
```

`VolumeManagerParam.newBuilder()` で `parameters` を構築します。

**パラメーター:**

- **cloudEndpoint** (*String*) -

    **[必須]**

    Zilliz Cloud エンドポイント（`https://api.cloud.zilliz.com`）です。

- **apiKey** (*String*) -

    **[必須]**

    Zilliz Cloud の Volume サービスでボリュームを管理するための十分な権限を持つ Zilliz Cloud API キーです。Zilliz Cloud API キーを取得するには、[API Keys](https://docs.zilliz.com/docs/manage-api-keys) の手順に従ってください。

## メソッド\{#methods}

- [createVolume()](./VolumeManager-createVolume)
- [describeVolume()](./VolumeManager-describeVolume)
- [listVolumes()](./VolumeManager-listVolumes)
- [deleteVolume()](./VolumeManager-deleteVolume)

## 例\{#example}

```java
import io.milvus.bulkwriter.VolumeManager;
import io.milvus.bulkwriter.VolumeManagerParam;

VolumeManagerParam volumeManagerParam = VolumeManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .build();

VolumeManager volumeManager = new VolumeManager(volumeManagerParam);
```
