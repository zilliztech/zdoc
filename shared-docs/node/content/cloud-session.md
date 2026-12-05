# CloudSession()

This page covers the Zilliz Cloud-only `session()` operation. It binds the client to a cluster by sending the cluster identifier as the `cluster_id` routing parameter on every request.

```typescript
milvusClient.session(clusterId)
```

**PARAMETERS:**

- **clusterId** (*string*) -

    The identifier of the Zilliz Cloud cluster that serves this client.

**RETURNS:**

*void*

**EXAMPLE:**

```typescript
const milvusClient = new MilvusClient({
    address: "https://in01-xxxxxxxx.aws-us-west-2.vectordb.zillizcloud.com:19530",
    token: "YOUR_API_KEY",
})

milvusClient.session("in01-xxxxxxxxxxxxxxxx")
```
