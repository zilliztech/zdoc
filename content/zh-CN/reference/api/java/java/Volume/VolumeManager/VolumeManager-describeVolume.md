---
title: "describeVolume() | Java"
slug: /java/java/VolumeManager-describeVolume
sidebar_label: "describeVolume()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "返回 Zilliz Cloud 存储卷的配置和状态。 | Java"
type: origin
token: shared-VolumeManager-describeVolume
sidebar_position: 4
displayed_sidebar: javaSidebar

---

# describeVolume()

返回 Zilliz Cloud 存储卷的配置和状态。

```java
public VolumeInfo describeVolume(DescribeVolumeRequest request)
```

## 参数\{#parameters}

在 `DescribeVolumeRequest` 构建器中将 `volumeName` 设置为存储卷的名称。

## 返回值\{#return-value}

返回的 `VolumeInfo` 提供以下 getter。每个 getter 均返回一个字符串。

| Getter | 值 |
| --- | --- |
| `getVolumeName()` | 存储卷名称 |
| `getType()` | 存储卷类型，为 `MANAGED` 或 `EXTERNAL` |
| `getRegionId()` | 区域 ID |
| `getStorageIntegrationId()` | 外部存储卷的存储集成 ID |
| `getPath()` | 存储集成内的路径 |
| `getStatus()` | 当前存储卷状态 |
| `getCreateTime()` | 创建时间 |

## 示例\{#example}

使用 [VolumeManager](./Volume-VolumeManager) 按名称查找存储卷。

```java
import io.milvus.bulkwriter.request.volume.DescribeVolumeRequest;
import io.milvus.bulkwriter.response.volume.VolumeInfo;

VolumeInfo info = volumeManager.describeVolume(
    DescribeVolumeRequest.builder().volumeName("bulk-data").build());
System.out.println(info.getStatus());
```
