### Set up RemoteBulkWriter

A `RemoteBulkWriter` writes processed data directly to a remote object storage bucket (such as AWS S3, Google Cloud Storage, Azure Blob Storage, or Alibaba Cloud OSS) so you can import it into {{var.product_name}}.

<div class="multipleCode">
    <a href="#python">Python</a>
    <a href="#java">Java</a>
</div>

```python
from pymilvus.bulk_writer import RemoteBulkWriter, BulkFileType

# Object storage credentials and bucket settings
ACCESS_KEY = "YOUR_ACCESS_KEY"
SECRET_KEY = "YOUR_SECRET_KEY"
BUCKET_NAME = "YOUR_BUCKET_NAME"

# Connection parameters for your remote object storage bucket (for example, AWS S3)
conn = RemoteBulkWriter.S3ConnectParam(
    endpoint="s3.us-east-1.amazonaws.com",
    access_key=ACCESS_KEY,
    secret_key=SECRET_KEY,
    bucket_name=BUCKET_NAME,
    secure=True,
)

writer = RemoteBulkWriter(
    schema=schema,
    remote_path="/",
    connect_param=conn,
    file_type=BulkFileType.PARQUET,
)

print("bulk writer created.")
```

```java
private static RemoteBulkWriter createRemoteBulkWriter(CreateCollectionReq.CollectionSchema collectionSchema) throws IOException {
    StorageConnectParam connectParam = S3ConnectParam.newBuilder()
            .withEndpoint(STORAGE_ENDPOINT)
            .withBucketName(BUCKET_NAME)
            .withAccessKey(ACCESS_KEY)
            .withSecretKey(SECRET_KEY)
            .build();

    RemoteBulkWriterParam bulkWriterParam = RemoteBulkWriterParam.newBuilder()
            .withCollectionSchema(collectionSchema)
            .withRemotePath("bulk_data")
            .withFileType(BulkFileType.PARQUET)
            .withChunkSize(128 * 1024 * 1024)
            .withConnectParam(connectParam)
            .build();

    return new RemoteBulkWriter(bulkWriterParam);
}
```
