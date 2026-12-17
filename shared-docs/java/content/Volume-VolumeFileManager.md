# VolumeFileManager

A `VolumeFileManager` instance maintains a connection to a specific volume on Zilliz Cloud's Volume service. Before uploading data files to a volume, you need to initiate a `VolumeFileManager` instance.

```java
io.milvus.bulkwriter.VolumeFileManager
```

## Constructor

This constructor initializes a new `VolumeFileManager` instance designed to maintain a connection to a specific volume on Zilliz Cloud's Volume service.

```java
VolumeFileManager(
    VolumeFileManager.newBuilder()
        .withCloudEndpoint(String cloudEndpoint)
        .withApiKey(String apiKey)
        .withVolumeName(String volumeName)
        .build();
)
```

**PARAMETERS:**

- **cloudEndpoint** (*str*) -

    **[REQUIRED]**

    The Zilliz Cloud endpoint, which is `https://api.cloud.zilliz.com`.

- **apiKey** (*str*) -

    **[REQUIRED]**

    Your Zilliz Cloud API key with sufficient permissions to manage volumes on Zilliz Cloud's Control Plane. To obtain a Zilliz Cloud API key, follow the steps on [API Keys](https://docs.zilliz.com/docs/manage-api-keys).

- **volumeName** (*str*) -

    **[REQUIRED]**

    The name of the target volume of this operation.

**RETURN TYPE:**

*VolumeFileManager*

**RETURNS:**

A `VolumeFileManager` instance that holds the connection settings for the target volume, with the following fields:

**PARAMETERS:**

- **cloudEndpoint** (*String*) -

    The Zilliz Cloud endpoint used to apply for the volume and refresh temporary storage credentials.

- **apiKey** (*String*) -

    The Zilliz Cloud API key used to authenticate volume access.

- **volumeName** (*String*) -

    The name of the target Zilliz Cloud volume.

- **connectType** (*ConnectType*) -

    The connection strategy used to access the volume. The value defaults to `ConnectType.AUTO`.

## Examples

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
