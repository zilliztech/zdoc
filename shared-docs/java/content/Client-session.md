# session()

This operation creates a session bound to a specific cluster ID for global-cluster deployments. Use it when you need DML or DQL operations to route to a chosen cluster instead of the current primary cluster.

```java
public MilvusClientV2Session session(String clusterId)
```

## Request Syntax

```java
MilvusClientV2Session session = client.session(String clusterId);
```

**PARAMETERS:**

- `clusterId` (*String*) -

    **[REQUIRED]**

The ID of the cluster to bind the session to. The value cannot be null or empty. Operations invoked through the returned session route to this cluster.

**RETURN TYPE:**

*MilvusClientV2Session*

**RETURNS:**

The returned session exposes cluster-scoped variants of vector operations such as `search()`, `hybridSearch()`, `query()`, `get()`, `queryIterator()`, `searchIterator()`, and their supported async forms. Call `close()` when the session should no longer be used.

A **MilvusClientV2Session** object contains the following fields:

**PARAMETERS:**

- **clusterId** (*String*) -

    The ID of the cluster the session is bound to. Read it with `getClusterId()`. Operations invoked through the session route to this cluster.

**EXCEPTIONS:**

- **MilvusClientException**<br/>
  This exception will be raised if `clusterId` is null or empty.

- **MilvusClientException**<br/>
  This exception will be raised when any session operation fails.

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
