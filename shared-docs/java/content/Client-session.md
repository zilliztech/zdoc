# session()

Creates a read-only session for a specific cluster in a global cluster.

```java
public MilvusClientV2Session session(String clusterId)
```

**PARAMETERS:**

- `clusterId` (*String*, required) — The ID of the cluster that should serve the reads. A null or empty ID raises `MilvusClientException`.

**RETURNS:**

A `MilvusClientV2Session` that routes queries, searches, and reads by ID to the selected cluster. The session also exposes `executeDql`, `grep`, and `grepAsync`. Use `getClusterId()` to check the binding. Close the session when you finish reading.

## executeDql(ExecuteDqlReq request)

Executes an ordered batch of independent read-only search requests in the bound cluster. Each item may target a different database and collection.

```java
public ExecuteDqlResp executeDql(ExecuteDqlReq request)
```

**PARAMETERS:**

- `request` (*ExecuteDqlReq*) — The execute DQL request. When `timeoutMs` is set, it provides the server-side execution budget instead of being combined with the client-wide gRPC deadline.

**RETURNS:**

An `ExecuteDqlResp` whose per-item results are positionally aligned with the input requests. A per-item server failure is captured in `DqlResult.getError()` rather than aborting the batch.

## grep(GrepReq request)

Matches a `VarChar` or `Text` field using a QueryScan grep chain in the bound cluster. Older servers may ignore the chain.

```java
public QueryResp grep(GrepReq request)
```

**PARAMETERS:**

- `request` (*GrepReq*) — The grep request.

**RETURNS:**

A `QueryResp` containing the matching entities and a `matchField` column with the matching-line details: `content`, `line_number`, `line_start_offset`, `starts`, and `ends`.

## grepAsync(GrepReq request)

Matches a `VarChar` or `Text` field using a QueryScan grep chain asynchronously in the bound cluster.

```java
public CompletableFuture<QueryResp> grepAsync(GrepReq request)
```

**PARAMETERS:**

- `request` (*GrepReq*) — The grep request.

**RETURNS:**

A `CompletableFuture<QueryResp>` completed with the query response, or exceptionally when the operation fails.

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
