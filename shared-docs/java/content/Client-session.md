# session()

Creates a read-only session for a specific cluster in a global cluster.

```java
public MilvusClientV2Session session(String clusterId)
```

**PARAMETERS:**

- `clusterId` (*String*, required) — The ID of the cluster that should serve the reads. A null or empty ID raises `MilvusClientException`.

**RETURNS:**

A `MilvusClientV2Session` that routes queries, searches, and reads by ID to the selected cluster. Use `getClusterId()` to check the binding. Close the session when you finish reading.

## Example

```java
import io.milvus.v2.client.MilvusClientV2Session;
import io.milvus.v2.service.vector.request.QueryReq;
import io.milvus.v2.service.vector.response.QueryResp;
import java.util.Arrays;

MilvusClientV2Session session = client.session("cluster-a");
try {
    QueryResp resp = session.query(QueryReq.builder()
        .collectionName("book_catalog")
        .filter("category == \"database\"")
        .outputFields(Arrays.asList("id", "title"))
        .limit(10)
        .build());
    System.out.println(resp.getQueryResults().size());
} finally {
    session.close();
}
```
