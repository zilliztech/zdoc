# uploadFilesAsync()

This operation asynchronously uploads a file or directory to a Zilliz Cloud volume with configurable retry, concurrency, multipart, and progress reporting.

```java
public CompletableFuture<UploadFilesResult> uploadFilesAsync(UploadFilesRequest request)
```

## Request Syntax

```java
UploadFilesRequest.builder()
    .sourceFilePath(sourceFilePath)
    .targetVolumePath(targetVolumePath)
    .uploadConcurrency(uploadConcurrency)
    .maxRetries(maxRetries)
    .retryIntervalMillis(retryIntervalMillis)
    .progressListener(progressListener)
    .partSizeBytes(partSizeBytes)
    .build();
```

**BUILDER METHODS:**

- `sourceFilePath(String sourceFilePath)`

    The local file or directory to upload.

- `targetVolumePath(String targetVolumePath)`

    The destination directory inside the volume.

- `uploadConcurrency(int uploadConcurrency)`

    The maximum number of files uploaded concurrently.

- `maxRetries(int maxRetries)`

    The maximum number of retries for each file.

- `retryIntervalMillis(long retryIntervalMillis)`

    The delay between retry attempts in milliseconds.

- `progressListener(ProgressListener progressListener)`

    A callback that receives UploadProgress snapshots.

- `partSizeBytes(long partSizeBytes)`

    The multipart upload part size in bytes. Non-positive values enable automatic sizing.

**RETURN TYPE:**

*CompletableFuture&lt;UploadFilesResult&gt;*

**RETURNS:**

A **CompletableFuture** that completes with an **UploadFilesResult** once all files have been uploaded, identifying the target volume and the uploaded path, with the following fields:

**PARAMETERS:**

- **volumeName** (*String*) -

    The name of the volume to which the files were uploaded.

- **path** (*String*) -

    The path of the uploaded files within the volume.

## Example

```java
CompletableFuture<UploadFilesResult> future = volumeFileManager.uploadFilesAsync(UploadFilesRequest.builder()
    .sourceFilePath("./data")
    .targetVolumePath("imports/")
    .uploadConcurrency(5)
    .maxRetries(5)
    .progressListener(progress -> System.out.println(progress.getPercent()))
    .build());
try {
    UploadFilesResult result = future.join();
    System.out.println(result.getPath());
} catch (java.util.concurrent.CompletionException error) {
    System.err.println(error.getCause());
    throw error;
} finally {
    volumeFileManager.shutdownGracefully();
}
```
