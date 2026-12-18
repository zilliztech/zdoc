---
title: "describeVolume() | Java"
slug: /java/java/VolumeManager-describeVolume
sidebar_label: "describeVolume()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Zilliz Cloud ボリュームの設定とステータスを返します。 | Java"
type: origin
token: shared-VolumeManager-describeVolume
sidebar_position: 4
displayed_sidebar: javaSidebar

---

# describeVolume()

Zilliz Cloud ボリュームの設定とステータスを返します。

```java
public VolumeInfo describeVolume(DescribeVolumeRequest request)
```

## パラメーター\{#parameters}

`volumeName` にボリューム名を設定するには、`DescribeVolumeRequest` ビルダーを使用します。

## 戻り値\{#return-value}

返された `VolumeInfo` は、以下のゲッターを提供します。各ゲッターは文字列を返します。

| ゲッター | 値 |
| --- | --- |
| `getVolumeName()` | ボリューム名 |
| `getType()` | ボリュームタイプ（`MANAGED` または `EXTERNAL`） |
| `getRegionId()` | リージョン ID |
| `getStorageIntegrationId()` | 外部ボリュームのストレージ統合 ID |
| `getPath()` | ストレージ統合内のパス |
| `getStatus()` | ボリュームの現在のステータス |
| `getCreateTime()` | 作成時刻 |

## 例\{#example}

[VolumeManager](./Volume-VolumeManager) を使用して、名前でボリュームを検索します。

```java
import io.milvus.bulkwriter.request.volume.DescribeVolumeRequest;
import io.milvus.bulkwriter.response.volume.VolumeInfo;

VolumeInfo info = volumeManager.describeVolume(
    DescribeVolumeRequest.builder().volumeName("bulk-data").build());
System.out.println(info.getStatus());
```
