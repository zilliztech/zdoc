# deleteVolume()

This operation deletes a volume.

```java
public void deleteVolume(DeleteVolumeRequest request)
```

## Request Syntax

```java
volumeManager.deleteVolume(DeleteVolumeRequest.builder()
    .volumeName(volumeName)
    .build());
```

**PARAMETERS**

- **volumeName** (*String*) -

    **[REQUIRED]**

    The name of the volume to delete.

## Example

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
