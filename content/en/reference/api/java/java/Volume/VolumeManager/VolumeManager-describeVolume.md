---
title: "describeVolume() | Java"
slug: /java/java/VolumeManager-describeVolume
sidebar_label: "describeVolume()"
beta: FALSE
added_since: FALSE
last_modified: FALSE
deprecate_since: FALSE
notebook: FALSE
description: "Returns the configuration and status of a Zilliz Cloud volume. | Java"
type: origin
token: shared-VolumeManager-describeVolume
sidebar_position: 4
displayed_sidebar: javaSidebar

---

# describeVolume()

Returns the configuration and status of a Zilliz Cloud volume.

```java
public VolumeInfo describeVolume(DescribeVolumeRequest request)
```

## Parameters\{#parameters}

Set `volumeName` to the name of the volume in the `DescribeVolumeRequest` builder.

## Return value\{#return-value}

The returned `VolumeInfo` provides the following getters. Each returns a string.

| Getter | Value |
| --- | --- |
| `getVolumeName()` | Volume name |
| `getType()` | Volume type, either `MANAGED` or `EXTERNAL` |
| `getRegionId()` | Region ID |
| `getStorageIntegrationId()` | Storage integration ID for an external volume |
| `getPath()` | Path within the storage integration |
| `getStatus()` | Current volume status |
| `getCreateTime()` | Creation time |

## Example\{#example}

Use a [VolumeManager](./Volume-VolumeManager) to look up a volume by name.

```java
import io.milvus.bulkwriter.request.volume.DescribeVolumeRequest;
import io.milvus.bulkwriter.response.volume.VolumeInfo;

VolumeInfo info = volumeManager.describeVolume(
    DescribeVolumeRequest.builder().volumeName("bulk-data").build());
System.out.println(info.getStatus());
```
