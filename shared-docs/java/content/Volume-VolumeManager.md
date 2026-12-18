# VolumeManager

Use `VolumeManager` to create, describe, list, and delete Zilliz Cloud volumes.

## Constructor

```java
public VolumeManager(VolumeManagerParam parameters)
```

Build `parameters` with `VolumeManagerParam.newBuilder()`.

**PARAMETERS:**

- **cloudEndpoint** (*String*) -

    **[REQUIRED]**

    The Zilliz Cloud endpoint, which is `https://api.cloud.zilliz.com`.

- **apiKey** (*String*) -

    **[REQUIRED]**

    Your Zilliz Cloud API key with sufficient permissions to manage volumes on Zilliz Cloud's Volume service. To obtain a Zilliz Cloud API key, follow the steps on [API Keys](https://docs.zilliz.com/docs/manage-api-keys).

## Methods

- [createVolume()](VolumeManager/createVolume.md)
- [describeVolume()](VolumeManager/describeVolume.md)
- [listVolumes()](VolumeManager/listVolumes.md)
- [deleteVolume()](VolumeManager/deleteVolume.md)

## Example

```java
import io.milvus.bulkwriter.VolumeManager;
import io.milvus.bulkwriter.VolumeManagerParam;

VolumeManagerParam volumeManagerParam = VolumeManagerParam.newBuilder()
    .withCloudEndpoint("https://api.cloud.zilliz.com")
    .withApiKey("YOUR_API_KEY")
    .build();

VolumeManager volumeManager = new VolumeManager(volumeManagerParam);
```
