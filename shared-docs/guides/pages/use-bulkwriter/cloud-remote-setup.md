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

## Dynamic schema support

When your schema enables dynamic fields (`enable_dynamic_field=True`), you can include undefined scalar fields in each row appended through `BulkWriter`. All undefined fields are automatically stored in the reserved `$meta` JSON field.

<div class="multipleCode">
    <a href="#python">Python</a>
    <a href="#java">Java</a>
</div>

```python
for i in range(10000):
    writer.append_row({
        "id": i,
        "vector": [random.uniform(-1, 1) for _ in range(768)],
        "dynamic_field_1": random.choice([True, False]),
        "dynamic_field_2": random.randint(0, 100),
    })

writer.commit()
```

```java
for (int i = 0; i < 10000; i++) {
    JsonObject row = new JsonObject();
    row.addProperty("id", Long.valueOf(i));
    row.add("vector", GSON_INSTANCE.toJsonTree(generateFloatVectors(768)));
    row.addProperty("dynamic_field_1", new Random().nextBoolean());
    row.addProperty("dynamic_field_2", new Random().nextInt(100));
    writer.appendRow(row);
}

writer.commit(false);
```
